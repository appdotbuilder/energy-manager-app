
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { devicesTable, energyConsumptionTable } from '../db/schema';
import { getUrgentActions } from '../handlers/get_urgent_actions';
import { type CreateDeviceInput } from '../schema';

describe('getUrgentActions', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no urgent actions exist', async () => {
    const result = await getUrgentActions();
    expect(result).toEqual([]);
  });

  it('should detect offline devices as urgent actions', async () => {
    await db.insert(devicesTable).values({
      name: 'Offline Charger',
      type: 'EV_CHARGER',
      status: 'OFFLINE',
      current_power: '0',
      daily_consumption: '0',
      is_controllable: true,
      location: 'Garage'
    }).execute();

    const result = await getUrgentActions();

    expect(result).toHaveLength(1);
    expect(result[0].action_type).toEqual('offline');
    expect(result[0].device_name).toEqual('Offline Charger');
    expect(result[0].device_type).toEqual('EV_CHARGER');
    expect(result[0].priority).toEqual('HIGH');
    expect(result[0].message).toContain('offline');
  });

  it('should detect high power EV charging as urgent action', async () => {
    await db.insert(devicesTable).values({
      name: 'Tesla Supercharger',
      type: 'EV_CHARGER',
      status: 'CHARGING',
      current_power: '7500', // 7.5kW - high power
      daily_consumption: '15.5',
      is_controllable: true,
      location: 'Garage'
    }).execute();

    const result = await getUrgentActions();

    expect(result).toHaveLength(1);
    expect(result[0].action_type).toEqual('high_power_charging');
    expect(result[0].device_name).toEqual('Tesla Supercharger');
    expect(result[0].priority).toEqual('MEDIUM');
    expect(result[0].message).toContain('7.5kW');
  });

  it('should detect high consumption devices from recent energy data', async () => {
    // Create a device first
    const deviceResult = await db.insert(devicesTable).values({
      name: 'Power Hungry HVAC',
      type: 'HVAC',
      status: 'HEATING',
      current_power: '2000',
      daily_consumption: '25.0',
      is_controllable: true,
      location: 'Main Floor'
    }).returning().execute();

    const deviceId = deviceResult[0].id;

    // Add recent high consumption data
    const recentTime = new Date();
    await db.insert(energyConsumptionTable).values({
      device_id: deviceId,
      timestamp: recentTime,
      power_consumption: '3500', // 3.5kW - high consumption
      energy_consumed: '0.5',
      cost: '0.15',
      rate_per_kwh: '0.30'
    }).execute();

    const result = await getUrgentActions();

    expect(result.length).toBeGreaterThan(0);
    const highConsumptionAction = result.find(action => action.action_type === 'high_consumption');
    expect(highConsumptionAction).toBeDefined();
    expect(highConsumptionAction?.device_name).toEqual('Power Hungry HVAC');
    expect(highConsumptionAction?.priority).toEqual('MEDIUM');
    expect(highConsumptionAction?.message).toContain('3.5kW');
  });

  it('should detect HVAC high heating demand', async () => {
    await db.insert(devicesTable).values({
      name: 'Main HVAC System',
      type: 'HVAC',
      status: 'HEATING',
      current_power: '4500', // High heating power
      daily_consumption: '30.0',
      is_controllable: true,
      location: 'Basement'
    }).execute();

    const result = await getUrgentActions();

    expect(result.length).toBeGreaterThan(0);
    const heatingAction = result.find(action => action.action_type === 'high_heating_demand');
    expect(heatingAction).toBeDefined();
    expect(heatingAction?.device_name).toEqual('Main HVAC System');
    expect(heatingAction?.priority).toEqual('LOW');
    expect(heatingAction?.message).toContain('working hard to heat');
  });

  it('should detect HVAC high cooling demand', async () => {
    await db.insert(devicesTable).values({
      name: 'Central Air System',
      type: 'HVAC',
      status: 'COOLING',
      current_power: '5000', // High cooling power
      daily_consumption: '35.0',
      is_controllable: true,
      location: 'Attic'
    }).execute();

    const result = await getUrgentActions();

    expect(result.length).toBeGreaterThan(0);
    const coolingAction = result.find(action => action.action_type === 'high_cooling_demand');
    expect(coolingAction).toBeDefined();
    expect(coolingAction?.device_name).toEqual('Central Air System');
    expect(coolingAction?.priority).toEqual('LOW');
    expect(coolingAction?.message).toContain('working hard to cool');
  });

  it('should sort actions by priority correctly', async () => {
    // Create devices with different priority actions
    await db.insert(devicesTable).values([
      {
        name: 'Offline Device',
        type: 'SMART_PLUG',
        status: 'OFFLINE', // HIGH priority
        current_power: '0',
        daily_consumption: '0',
        is_controllable: true
      },
      {
        name: 'Charging EV',
        type: 'EV_CHARGER',
        status: 'CHARGING', // MEDIUM priority
        current_power: '6000',
        daily_consumption: '20',
        is_controllable: true
      },
      {
        name: 'Working HVAC',
        type: 'HVAC',
        status: 'HEATING', // LOW priority
        current_power: '4200',
        daily_consumption: '25',
        is_controllable: true
      }
    ]).execute();

    const result = await getUrgentActions();

    expect(result.length).toBeGreaterThan(0);
    // First action should be HIGH priority (offline)
    expect(result[0].priority).toEqual('HIGH');
    expect(result[0].action_type).toEqual('offline');
  });

  it('should limit results to top 10 actions', async () => {
    // Create 15 offline devices to generate many urgent actions
    const devices = Array.from({ length: 15 }, (_, i) => ({
      name: `Offline Device ${i + 1}`,
      type: 'SMART_PLUG' as const,
      status: 'OFFLINE' as const,
      current_power: '0',
      daily_consumption: '0',
      is_controllable: true
    }));

    await db.insert(devicesTable).values(devices).execute();

    const result = await getUrgentActions();

    expect(result).toHaveLength(10); // Should be limited to 10
    expect(result.every(action => action.priority === 'HIGH')).toBe(true);
  });

  it('should handle devices without recent consumption data', async () => {
    await db.insert(devicesTable).values({
      name: 'Normal Device',
      type: 'SMART_THERMOSTAT',
      status: 'ONLINE',
      current_power: '500', // Normal power
      daily_consumption: '5.0',
      is_controllable: true
    }).execute();

    const result = await getUrgentActions();

    // Should not generate urgent actions for normal operation
    expect(result).toHaveLength(0);
  });
});
