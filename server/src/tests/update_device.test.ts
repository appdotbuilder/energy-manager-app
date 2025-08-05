
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { devicesTable } from '../db/schema';
import { type UpdateDeviceInput, type CreateDeviceInput } from '../schema';
import { updateDevice } from '../handlers/update_device';
import { eq } from 'drizzle-orm';

// Test device for initial creation
const testDevice: CreateDeviceInput = {
  name: 'Original Device',
  type: 'SMART_PLUG',
  status: 'OFFLINE',
  current_power: 50.5,
  is_controllable: true,
  location: 'Living Room',
  manufacturer: 'TestCorp',
  model: 'Model1',
  firmware_version: '1.0.0'
};

describe('updateDevice', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update device name', async () => {
    // Create initial device
    const created = await db.insert(devicesTable)
      .values({
        ...testDevice,
        current_power: testDevice.current_power.toString(),
        daily_consumption: '0'
      })
      .returning()
      .execute();

    const deviceId = created[0].id;

    // Update device name
    const updateInput: UpdateDeviceInput = {
      id: deviceId,
      name: 'Updated Device Name'
    };

    const result = await updateDevice(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(deviceId);
    expect(result.name).toEqual('Updated Device Name');
    expect(result.status).toEqual('OFFLINE'); // Should preserve original
    expect(result.current_power).toEqual(50.5); // Should preserve original
    expect(result.location).toEqual('Living Room'); // Should preserve original
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update multiple fields', async () => {
    // Create initial device
    const created = await db.insert(devicesTable)
      .values({
        ...testDevice,
        current_power: testDevice.current_power.toString(),
        daily_consumption: '0'
      })
      .returning()
      .execute();

    const deviceId = created[0].id;

    // Update multiple fields
    const updateInput: UpdateDeviceInput = {
      id: deviceId,
      name: 'Multi-Updated Device',
      status: 'ONLINE',
      current_power: 75.25,
      location: 'Kitchen',
      firmware_version: '2.0.0'
    };

    const result = await updateDevice(updateInput);

    // Verify all updated fields
    expect(result.name).toEqual('Multi-Updated Device');
    expect(result.status).toEqual('ONLINE');
    expect(result.current_power).toEqual(75.25);
    expect(result.location).toEqual('Kitchen');
    expect(result.firmware_version).toEqual('2.0.0');
    expect(result.manufacturer).toEqual('TestCorp'); // Should preserve original
    expect(result.model).toEqual('Model1'); // Should preserve original
  });

  it('should update device in database', async () => {
    // Create initial device
    const created = await db.insert(devicesTable)
      .values({
        ...testDevice,
        current_power: testDevice.current_power.toString(),
        daily_consumption: '0'
      })
      .returning()
      .execute();

    const deviceId = created[0].id;

    // Update device
    const updateInput: UpdateDeviceInput = {
      id: deviceId,
      name: 'Database Updated Device',
      status: 'CHARGING'
    };

    await updateDevice(updateInput);

    // Verify in database
    const devices = await db.select()
      .from(devicesTable)
      .where(eq(devicesTable.id, deviceId))
      .execute();

    expect(devices).toHaveLength(1);
    expect(devices[0].name).toEqual('Database Updated Device');
    expect(devices[0].status).toEqual('CHARGING');
    expect(devices[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle nullable fields correctly', async () => {
    // Create initial device
    const created = await db.insert(devicesTable)
      .values({
        ...testDevice,
        current_power: testDevice.current_power.toString(),
        daily_consumption: '0'
      })
      .returning()
      .execute();

    const deviceId = created[0].id;

    // Update with null values
    const updateInput: UpdateDeviceInput = {
      id: deviceId,
      location: null,
      firmware_version: null
    };

    const result = await updateDevice(updateInput);

    // Verify nullable fields
    expect(result.location).toBeNull();
    expect(result.firmware_version).toBeNull();
    expect(result.name).toEqual('Original Device'); // Should preserve original
  });

  it('should throw error for non-existent device', async () => {
    const updateInput: UpdateDeviceInput = {
      id: 999999,
      name: 'Non-existent Device'
    };

    expect(updateDevice(updateInput)).rejects.toThrow(/device with id 999999 not found/i);
  });

  it('should handle zero power correctly', async () => {
    // Create initial device
    const created = await db.insert(devicesTable)
      .values({
        ...testDevice,
        current_power: testDevice.current_power.toString(),
        daily_consumption: '0'
      })
      .returning()
      .execute();

    const deviceId = created[0].id;

    // Update with zero power
    const updateInput: UpdateDeviceInput = {
      id: deviceId,
      current_power: 0
    };

    const result = await updateDevice(updateInput);

    // Verify zero power is handled correctly
    expect(result.current_power).toEqual(0);
    expect(typeof result.current_power).toEqual('number');
  });
});
