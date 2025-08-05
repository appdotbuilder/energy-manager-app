
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { devicesTable } from '../db/schema';
import { type CreateDeviceInput } from '../schema';
import { getDeviceDetails } from '../handlers/get_device_details';

const testDevice: CreateDeviceInput = {
  name: 'Tesla Model 3 Charger',
  type: 'EV_CHARGER',
  status: 'CHARGING',
  current_power: 7200.50,
  is_controllable: true,
  location: 'Garage',
  manufacturer: 'Tesla',
  model: 'Wall Connector',
  firmware_version: 'v2.1.3'
};

describe('getDeviceDetails', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return device details when device exists', async () => {
    // Create test device
    const insertResult = await db.insert(devicesTable)
      .values({
        ...testDevice,
        current_power: testDevice.current_power.toString(),
        daily_consumption: '0' // Default value
      })
      .returning()
      .execute();

    const deviceId = insertResult[0].id;

    // Fetch device details
    const result = await getDeviceDetails(deviceId);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(deviceId);
    expect(result!.name).toEqual('Tesla Model 3 Charger');
    expect(result!.type).toEqual('EV_CHARGER');
    expect(result!.status).toEqual('CHARGING');
    expect(result!.current_power).toEqual(7200.50);
    expect(typeof result!.current_power).toEqual('number');
    expect(result!.daily_consumption).toEqual(0);
    expect(typeof result!.daily_consumption).toEqual('number');
    expect(result!.is_controllable).toEqual(true);
    expect(result!.location).toEqual('Garage');
    expect(result!.manufacturer).toEqual('Tesla');
    expect(result!.model).toEqual('Wall Connector');
    expect(result!.firmware_version).toEqual('v2.1.3');
    expect(result!.last_seen).toBeInstanceOf(Date);
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null when device does not exist', async () => {
    const result = await getDeviceDetails(999);
    expect(result).toBeNull();
  });

  it('should handle numeric conversions correctly', async () => {
    // Create device with specific numeric values
    const insertResult = await db.insert(devicesTable)
      .values({
        ...testDevice,
        current_power: '1234.56',
        daily_consumption: '78.9012'
      })
      .returning()
      .execute();

    const deviceId = insertResult[0].id;
    const result = await getDeviceDetails(deviceId);

    expect(result).not.toBeNull();
    expect(result!.current_power).toEqual(1234.56);
    expect(typeof result!.current_power).toEqual('number');
    expect(result!.daily_consumption).toEqual(78.9012);
    expect(typeof result!.daily_consumption).toEqual('number');
  });

  it('should handle null optional fields correctly', async () => {
    // Create device with minimal required fields
    const minimalDevice = {
      name: 'Minimal Device',
      type: 'SMART_PLUG' as const,
      status: 'ONLINE' as const,
      current_power: '100.00',
      daily_consumption: '5.0000',
      is_controllable: false,
      location: null,
      manufacturer: null,
      model: null,
      firmware_version: null
    };

    const insertResult = await db.insert(devicesTable)
      .values(minimalDevice)
      .returning()
      .execute();

    const deviceId = insertResult[0].id;
    const result = await getDeviceDetails(deviceId);

    expect(result).not.toBeNull();
    expect(result!.name).toEqual('Minimal Device');
    expect(result!.location).toBeNull();
    expect(result!.manufacturer).toBeNull();
    expect(result!.model).toBeNull();
    expect(result!.firmware_version).toBeNull();
    expect(result!.current_power).toEqual(100);
    expect(result!.daily_consumption).toEqual(5);
  });
});
