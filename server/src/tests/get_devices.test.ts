
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { devicesTable } from '../db/schema';
import { getDevices } from '../handlers/get_devices';

describe('getDevices', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no devices exist', async () => {
    const result = await getDevices();
    expect(result).toEqual([]);
  });

  it('should return all devices with correct data types', async () => {
    // Create test devices
    await db.insert(devicesTable).values([
      {
        name: 'Tesla Model 3 Charger',
        type: 'EV_CHARGER',
        status: 'CHARGING',
        current_power: '7200.00',
        daily_consumption: '24.5000',
        is_controllable: true,
        location: 'Garage',
        manufacturer: 'Tesla',
        model: 'Wall Connector',
        firmware_version: 'v2.1.3'
      },
      {
        name: 'Main HVAC System',
        type: 'HVAC',
        status: 'COOLING',
        current_power: '3500.50',
        daily_consumption: '18.2500',
        is_controllable: true,
        location: 'Central',
        manufacturer: 'Nest',
        model: 'Learning Thermostat',
        firmware_version: 'v5.9.3'
      }
    ]).execute();

    const result = await getDevices();

    expect(result).toHaveLength(2);

    // Verify first device
    const evCharger = result.find(d => d.name === 'Tesla Model 3 Charger');
    expect(evCharger).toBeDefined();
    expect(evCharger!.type).toEqual('EV_CHARGER');
    expect(evCharger!.status).toEqual('CHARGING');
    expect(evCharger!.current_power).toEqual(7200);
    expect(typeof evCharger!.current_power).toBe('number');
    expect(evCharger!.daily_consumption).toEqual(24.5);
    expect(typeof evCharger!.daily_consumption).toBe('number');
    expect(evCharger!.is_controllable).toBe(true);
    expect(evCharger!.location).toEqual('Garage');
    expect(evCharger!.manufacturer).toEqual('Tesla');
    expect(evCharger!.model).toEqual('Wall Connector');
    expect(evCharger!.firmware_version).toEqual('v2.1.3');
    expect(evCharger!.id).toBeDefined();
    expect(evCharger!.last_seen).toBeInstanceOf(Date);
    expect(evCharger!.created_at).toBeInstanceOf(Date);
    expect(evCharger!.updated_at).toBeInstanceOf(Date);

    // Verify second device
    const hvacSystem = result.find(d => d.name === 'Main HVAC System');
    expect(hvacSystem).toBeDefined();
    expect(hvacSystem!.type).toEqual('HVAC');
    expect(hvacSystem!.status).toEqual('COOLING');
    expect(hvacSystem!.current_power).toEqual(3500.5);
    expect(typeof hvacSystem!.current_power).toBe('number');
    expect(hvacSystem!.daily_consumption).toEqual(18.25);
    expect(typeof hvacSystem!.daily_consumption).toBe('number');
  });

  it('should handle nullable fields correctly', async () => {
    // Create device with nullable fields as null
    await db.insert(devicesTable).values({
      name: 'Smart Plug',
      type: 'SMART_PLUG',
      status: 'ONLINE',
      current_power: '150.00',
      daily_consumption: '1.2000',
      is_controllable: true,
      location: null,
      manufacturer: null,
      model: null,
      firmware_version: null
    }).execute();

    const result = await getDevices();

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('Smart Plug');
    expect(result[0].location).toBeNull();
    expect(result[0].manufacturer).toBeNull();
    expect(result[0].model).toBeNull();
    expect(result[0].firmware_version).toBeNull();
    expect(result[0].current_power).toEqual(150);
    expect(result[0].daily_consumption).toEqual(1.2);
  });
});
