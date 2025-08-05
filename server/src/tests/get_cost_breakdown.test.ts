
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { devicesTable, energyConsumptionTable } from '../db/schema';
import { getCostBreakdown } from '../handlers/get_cost_breakdown';
import { type CreateDeviceInput } from '../schema';

describe('getCostBreakdown', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return cost breakdown with empty data when no devices exist', async () => {
    const result = await getCostBreakdown();

    expect(result.device_costs).toEqual([]);
    expect(result.time_of_use_costs.peak_hours_cost).toEqual(0);
    expect(result.time_of_use_costs.off_peak_hours_cost).toEqual(0);
    expect(result.time_of_use_costs.peak_percentage).toEqual(0);
  });

  it('should calculate device costs and percentages correctly', async () => {
    // Create test devices
    const device1 = await db.insert(devicesTable)
      .values({
        name: 'EV Charger',
        type: 'EV_CHARGER',
        status: 'CHARGING',
        current_power: '7200.00',
        daily_consumption: '36.0000',
        is_controllable: true
      })
      .returning()
      .execute();

    const device2 = await db.insert(devicesTable)
      .values({
        name: 'HVAC System',
        type: 'HVAC',
        status: 'HEATING',
        current_power: '3500.00',
        daily_consumption: '28.0000',
        is_controllable: true
      })
      .returning()
      .execute();

    // Create energy consumption data for current month
    const today = new Date();
    const currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // Daily consumption for device 1
    await db.insert(energyConsumptionTable)
      .values({
        device_id: device1[0].id,
        timestamp: today,
        power_consumption: '7200.00',
        energy_consumed: '7.2000',
        cost: '4.32',
        rate_per_kwh: '0.6000'
      })
      .execute();

    // Monthly consumption for device 1
    await db.insert(energyConsumptionTable)
      .values({
        device_id: device1[0].id,
        timestamp: currentMonth,
        power_consumption: '7200.00',
        energy_consumed: '144.0000',
        cost: '86.40',
        rate_per_kwh: '0.6000'
      })
      .execute();

    // Daily consumption for device 2
    await db.insert(energyConsumptionTable)
      .values({
        device_id: device2[0].id,
        timestamp: today,
        power_consumption: '3500.00',
        energy_consumed: '3.5000',
        cost: '2.10',
        rate_per_kwh: '0.6000'
      })
      .execute();

    // Monthly consumption for device 2
    await db.insert(energyConsumptionTable)
      .values({
        device_id: device2[0].id,
        timestamp: currentMonth,
        power_consumption: '3500.00',
        energy_consumed: '70.0000',
        cost: '42.00',
        rate_per_kwh: '0.6000'
      })
      .execute();

    const result = await getCostBreakdown();

    expect(result.device_costs).toHaveLength(2);
    
    const evCharger = result.device_costs.find(d => d.device_type === 'EV_CHARGER');
    const hvacSystem = result.device_costs.find(d => d.device_type === 'HVAC');

    expect(evCharger).toBeDefined();
    expect(evCharger!.device_name).toEqual('EV Charger');
    expect(evCharger!.daily_cost).toEqual(4.32);
    expect(evCharger!.monthly_cost).toEqual(90.72); // 4.32 + 86.40
    expect(evCharger!.percentage_of_total).toBeGreaterThan(0);

    expect(hvacSystem).toBeDefined();
    expect(hvacSystem!.device_name).toEqual('HVAC System');
    expect(hvacSystem!.daily_cost).toEqual(2.10);
    expect(hvacSystem!.monthly_cost).toEqual(44.10); // 2.10 + 42.00

    // Verify percentages add up to 100%
    const totalPercentage = result.device_costs.reduce((sum, device) => sum + device.percentage_of_total, 0);
    expect(Math.abs(totalPercentage - 100)).toBeLessThan(0.1);
  });

  it('should calculate time-of-use costs correctly', async () => {
    // Create a test device
    const device = await db.insert(devicesTable)
      .values({
        name: 'Test Device',
        type: 'SMART_PLUG',
        status: 'ONLINE',
        current_power: '1000.00',
        daily_consumption: '24.0000',
        is_controllable: true
      })
      .returning()
      .execute();

    const today = new Date();
    
    // Create peak hour consumption (2 PM)
    const peakTime = new Date(today);
    peakTime.setHours(14, 0, 0, 0);
    
    await db.insert(energyConsumptionTable)
      .values({
        device_id: device[0].id,
        timestamp: peakTime,
        power_consumption: '1000.00',
        energy_consumed: '1.0000',
        cost: '0.80',
        rate_per_kwh: '0.8000'
      })
      .execute();

    // Create off-peak hour consumption (2 AM)
    const offPeakTime = new Date(today);
    offPeakTime.setHours(2, 0, 0, 0);
    
    await db.insert(energyConsumptionTable)
      .values({
        device_id: device[0].id,
        timestamp: offPeakTime,
        power_consumption: '1000.00',
        energy_consumed: '1.0000',
        cost: '0.40',
        rate_per_kwh: '0.4000'
      })
      .execute();

    const result = await getCostBreakdown();

    expect(result.time_of_use_costs.peak_hours_cost).toEqual(0.80);
    expect(result.time_of_use_costs.off_peak_hours_cost).toEqual(0.40);
    expect(result.time_of_use_costs.peak_percentage).toEqual(66.7); // 0.80 / 1.20 * 100
  });

  it('should handle devices with no consumption data', async () => {
    // Create device without any consumption data
    await db.insert(devicesTable)
      .values({
        name: 'Unused Device',
        type: 'BATTERY',
        status: 'IDLE',
        current_power: '0.00',
        daily_consumption: '0.0000',
        is_controllable: false
      })
      .execute();

    const result = await getCostBreakdown();

    expect(result.device_costs).toHaveLength(1);
    expect(result.device_costs[0].daily_cost).toEqual(0);
    expect(result.device_costs[0].monthly_cost).toEqual(0);
    expect(result.device_costs[0].percentage_of_total).toEqual(0);
    expect(result.time_of_use_costs.peak_hours_cost).toEqual(0);
    expect(result.time_of_use_costs.off_peak_hours_cost).toEqual(0);
  });
});
