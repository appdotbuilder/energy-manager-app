
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { devicesTable, energyConsumptionTable } from '../db/schema';
import { getHouseholdOverview } from '../handlers/get_household_overview';

describe('getHouseholdOverview', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return default values when no data exists', async () => {
    const result = await getHouseholdOverview();

    expect(result.current_power).toEqual(0);
    expect(result.daily_consumption).toEqual(0);
    expect(result.daily_cost).toEqual(0);
    expect(result.monthly_consumption).toEqual(0);
    expect(result.monthly_cost).toEqual(0);
    expect(result.peak_demand_today).toEqual(0);
    expect(result.generated_today).toEqual(0);
    expect(result.battery_level).toBeNull();
  });

  it('should calculate current power from online devices', async () => {
    // Create test devices
    await db.insert(devicesTable).values([
      {
        name: 'EV Charger',
        type: 'EV_CHARGER',
        status: 'CHARGING',
        current_power: '2500.00',
        daily_consumption: '0.0000',
        is_controllable: true
      },
      {
        name: 'HVAC System',
        type: 'HVAC',
        status: 'HEATING',
        current_power: '1500.50',
        daily_consumption: '0.0000',
        is_controllable: true
      },
      {
        name: 'Offline Device',
        type: 'SMART_PLUG',
        status: 'OFFLINE',
        current_power: '500.00',
        daily_consumption: '0.0000',
        is_controllable: false
      }
    ]).execute();

    const result = await getHouseholdOverview();

    // Should only include online devices (2500 + 1500.5 = 4000.5)
    expect(result.current_power).toEqual(4000.5);
  });

  it('should calculate daily consumption and costs', async () => {
    // Create a device first
    const deviceResult = await db.insert(devicesTable).values({
      name: 'Test Device',
      type: 'SMART_PLUG',
      status: 'ONLINE',
      current_power: '100.00',
      daily_consumption: '0.0000',
      is_controllable: true
    }).returning().execute();

    const deviceId = deviceResult[0].id;

    // Create energy consumption records for today
    const today = new Date();
    const todayMorning = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 8, 0);
    const todayAfternoon = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 14, 0);

    await db.insert(energyConsumptionTable).values([
      {
        device_id: deviceId,
        timestamp: todayMorning,
        power_consumption: '2000.00', // 2kW
        energy_consumed: '5.2500', // 5.25 kWh
        cost: '1.58', // $1.58
        rate_per_kwh: '0.3000'
      },
      {
        device_id: deviceId,
        timestamp: todayAfternoon,
        power_consumption: '3000.00', // 3kW (peak)
        energy_consumed: '7.7500', // 7.75 kWh
        cost: '2.33', // $2.33
        rate_per_kwh: '0.3000'
      }
    ]).execute();

    const result = await getHouseholdOverview();

    expect(result.daily_consumption).toEqual(13); // 5.25 + 7.75
    expect(result.daily_cost).toEqual(3.91); // 1.58 + 2.33
    expect(result.peak_demand_today).toEqual(3); // 3000W = 3kW
  });

  it('should calculate monthly consumption and costs', async () => {
    // Create a device first
    const deviceResult = await db.insert(devicesTable).values({
      name: 'Monthly Test Device',
      type: 'HVAC',
      status: 'ONLINE',
      current_power: '1000.00',
      daily_consumption: '0.0000',
      is_controllable: true
    }).returning().execute();

    const deviceId = deviceResult[0].id;

    // Create consumption records for this month and last month
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 15); // Middle of this month
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15); // Middle of last month

    await db.insert(energyConsumptionTable).values([
      {
        device_id: deviceId,
        timestamp: thisMonth,
        power_consumption: '1500.00',
        energy_consumed: '25.0000',
        cost: '7.50',
        rate_per_kwh: '0.3000'
      },
      {
        device_id: deviceId,
        timestamp: lastMonth,
        power_consumption: '1200.00',
        energy_consumed: '15.0000',
        cost: '4.50',
        rate_per_kwh: '0.3000'
      }
    ]).execute();

    const result = await getHouseholdOverview();

    // Should only include this month's data
    expect(result.monthly_consumption).toEqual(25);
    expect(result.monthly_cost).toEqual(7.5);
  });

  it('should calculate solar generation from solar panels', async () => {
    // Create solar panel device
    const solarResult = await db.insert(devicesTable).values({
      name: 'Solar Panel',
      type: 'SOLAR_PANEL',
      status: 'GENERATING',
      current_power: '3000.00',
      daily_consumption: '0.0000',
      is_controllable: false
    }).returning().execute();

    const solarId = solarResult[0].id;

    // Create negative consumption for solar generation (today)
    const today = new Date();
    const todayNoon = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0);

    await db.insert(energyConsumptionTable).values({
      device_id: solarId,
      timestamp: todayNoon,
      power_consumption: '-2500.00', // Negative for generation
      energy_consumed: '-8.5000', // Negative kWh generated
      cost: '-2.55', // Credit/savings
      rate_per_kwh: '0.3000'
    }).execute();

    const result = await getHouseholdOverview();

    // Generated today should be positive value (absolute of negative consumption)
    expect(result.generated_today).toEqual(8.5);
  });

  it('should calculate battery level from battery device', async () => {
    // Create battery device
    await db.insert(devicesTable).values({
      name: 'Home Battery',
      type: 'BATTERY',
      status: 'IDLE',
      current_power: '850.00', // 850W = ~85% of 1000W capacity
      daily_consumption: '0.0000',
      is_controllable: true
    }).execute();

    const result = await getHouseholdOverview();

    // Battery level calculated from power (850W / 1000W * 100 = 85%)
    expect(result.battery_level).toEqual(85);
  });

  it('should handle multiple devices and complex scenarios', async () => {
    // Create multiple devices
    const deviceResults = await db.insert(devicesTable).values([
      {
        name: 'EV Charger',
        type: 'EV_CHARGER',
        status: 'CHARGING',
        current_power: '7200.00',
        daily_consumption: '0.0000',
        is_controllable: true
      },
      {
        name: 'Solar Array',
        type: 'SOLAR_PANEL',
        status: 'GENERATING',
        current_power: '4500.00',
        daily_consumption: '0.0000',
        is_controllable: false
      }
    ]).returning().execute();

    const evId = deviceResults[0].id;
    const solarId = deviceResults[1].id;

    // Create mixed consumption data for today
    const today = new Date();
    const todayMorning = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 9, 0);

    await db.insert(energyConsumptionTable).values([
      {
        device_id: evId,
        timestamp: todayMorning,
        power_consumption: '7200.00',
        energy_consumed: '18.0000',
        cost: '5.40',
        rate_per_kwh: '0.3000'
      },
      {
        device_id: solarId,
        timestamp: todayMorning,
        power_consumption: '-4500.00',
        energy_consumed: '-12.0000',
        cost: '-3.60',
        rate_per_kwh: '0.3000'
      }
    ]).execute();

    const result = await getHouseholdOverview();

    expect(typeof result.current_power).toBe('number');
    expect(typeof result.daily_consumption).toBe('number');
    expect(typeof result.daily_cost).toBe('number');
    expect(typeof result.generated_today).toBe('number');
    expect(result.current_power).toEqual(11700); // 7200 + 4500
    expect(result.generated_today).toEqual(12); // Absolute value of solar generation
  });
});
