
import { db } from '../db';
import { devicesTable, deviceControlsTable } from '../db/schema';
import { type DeviceControlInput, type DeviceControl } from '../schema';
import { eq } from 'drizzle-orm';

export const controlDevice = async (input: DeviceControlInput): Promise<DeviceControl> => {
  try {
    // First, verify the device exists and is controllable
    const device = await db.select()
      .from(devicesTable)
      .where(eq(devicesTable.id, input.device_id))
      .execute();

    if (device.length === 0) {
      throw new Error(`Device with id ${input.device_id} not found`);
    }

    if (!device[0].is_controllable) {
      throw new Error(`Device with id ${input.device_id} is not controllable`);
    }

    // Insert the control command
    const result = await db.insert(deviceControlsTable)
      .values({
        device_id: input.device_id,
        control_type: input.control_type,
        control_value: input.control_value,
        applied_by: input.applied_by
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Device control failed:', error);
    throw error;
  }
};
