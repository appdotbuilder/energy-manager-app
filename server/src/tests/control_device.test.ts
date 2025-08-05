
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { devicesTable, deviceControlsTable } from '../db/schema';
import { type DeviceControlInput, type CreateDeviceInput } from '../schema';
import { controlDevice } from '../handlers/control_device';
import { eq } from 'drizzle-orm';

// Test device data
const controllableDevice: CreateDeviceInput = {
  name: 'Smart Thermostat',
  type: 'SMART_THERMOSTAT',
  status: 'ONLINE',
  current_power: 50,
  is_controllable: true,
  location: 'Living Room',
  manufacturer: 'Nest',
  model: 'Learning Thermostat',
  firmware_version: '1.2.3'
};

const nonControllableDevice: CreateDeviceInput = {
  name: 'Solar Panel',
  type: 'SOLAR_PANEL',
  status: 'GENERATING',
  current_power: 2500,
  is_controllable: false,
  location: 'Roof',
  manufacturer: 'Tesla',
  model: 'Solar Roof',
  firmware_version: '2.1.0'
};

const testControlInput: DeviceControlInput = {
  device_id: 1,
  control_type: 'temperature',
  control_value: '22.5',
  applied_by: 'user123'
};

describe('controlDevice', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a device control record for controllable device', async () => {
    // Create a controllable device first
    const deviceResult = await db.insert(devicesTable)
      .values({
        ...controllableDevice,
        current_power: controllableDevice.current_power.toString(),
        daily_consumption: '0.5'
      })
      .returning()
      .execute();

    const deviceId = deviceResult[0].id;
    const controlInput = { ...testControlInput, device_id: deviceId };

    const result = await controlDevice(controlInput);

    // Verify the control record
    expect(result.device_id).toEqual(deviceId);
    expect(result.control_type).toEqual('temperature');
    expect(result.control_value).toEqual('22.5');
    expect(result.applied_by).toEqual('user123');
    expect(result.id).toBeDefined();
    expect(result.applied_at).toBeInstanceOf(Date);
  });

  it('should save control record to database', async () => {
    // Create a controllable device first
    const deviceResult = await db.insert(devicesTable)
      .values({
        ...controllableDevice,
        current_power: controllableDevice.current_power.toString(),
        daily_consumption: '0.5'
      })
      .returning()
      .execute();

    const deviceId = deviceResult[0].id;
    const controlInput = { ...testControlInput, device_id: deviceId };

    const result = await controlDevice(controlInput);

    // Query the database to verify the record was saved
    const controls = await db.select()
      .from(deviceControlsTable)
      .where(eq(deviceControlsTable.id, result.id))
      .execute();

    expect(controls).toHaveLength(1);
    expect(controls[0].device_id).toEqual(deviceId);
    expect(controls[0].control_type).toEqual('temperature');
    expect(controls[0].control_value).toEqual('22.5');
    expect(controls[0].applied_by).toEqual('user123');
    expect(controls[0].applied_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent device', async () => {
    const controlInput = { ...testControlInput, device_id: 999 };

    await expect(controlDevice(controlInput)).rejects.toThrow(/Device with id 999 not found/i);
  });

  it('should throw error for non-controllable device', async () => {
    // Create a non-controllable device
    const deviceResult = await db.insert(devicesTable)
      .values({
        ...nonControllableDevice,
        current_power: nonControllableDevice.current_power.toString(),
        daily_consumption: '5.2'
      })
      .returning()
      .execute();

    const deviceId = deviceResult[0].id;
    const controlInput = { ...testControlInput, device_id: deviceId };

    await expect(controlDevice(controlInput)).rejects.toThrow(/Device with id \d+ is not controllable/i);
  });

  it('should handle different control types correctly', async () => {
    // Create a controllable device
    const deviceResult = await db.insert(devicesTable)
      .values({
        ...controllableDevice,
        current_power: controllableDevice.current_power.toString(),
        daily_consumption: '0.5'
      })
      .returning()
      .execute();

    const deviceId = deviceResult[0].id;

    // Test different control types
    const powerControlInput: DeviceControlInput = {
      device_id: deviceId,
      control_type: 'power_state',
      control_value: 'ON',
      applied_by: 'system'
    };

    const result = await controlDevice(powerControlInput);

    expect(result.control_type).toEqual('power_state');
    expect(result.control_value).toEqual('ON');
    expect(result.applied_by).toEqual('system');
  });

  it('should handle null applied_by value', async () => {
    // Create a controllable device
    const deviceResult = await db.insert(devicesTable)
      .values({
        ...controllableDevice,
        current_power: controllableDevice.current_power.toString(),
        daily_consumption: '0.5'
      })
      .returning()
      .execute();

    const deviceId = deviceResult[0].id;
    const controlInput: DeviceControlInput = {
      device_id: deviceId,
      control_type: 'temperature',
      control_value: '20.0',
      applied_by: null
    };

    const result = await controlDevice(controlInput);

    expect(result.applied_by).toBeNull();
    expect(result.control_type).toEqual('temperature');
    expect(result.control_value).toEqual('20.0');
  });
});
