
import { db } from '../db';
import { devicesTable } from '../db/schema';
import { type UpdateDeviceInput, type Device } from '../schema';
import { eq } from 'drizzle-orm';

export const updateDevice = async (input: UpdateDeviceInput): Promise<Device> => {
  try {
    // First, verify the device exists
    const existingDevice = await db.select()
      .from(devicesTable)
      .where(eq(devicesTable.id, input.id))
      .execute();

    if (existingDevice.length === 0) {
      throw new Error(`Device with id ${input.id} not found`);
    }

    // Build update object with only provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.name !== undefined) {
      updateData.name = input.name;
    }
    if (input.status !== undefined) {
      updateData.status = input.status;
    }
    if (input.current_power !== undefined) {
      updateData.current_power = input.current_power.toString();
    }
    if (input.location !== undefined) {
      updateData.location = input.location;
    }
    if (input.firmware_version !== undefined) {
      updateData.firmware_version = input.firmware_version;
    }

    // Update the device
    const result = await db.update(devicesTable)
      .set(updateData)
      .where(eq(devicesTable.id, input.id))
      .returning()
      .execute();

    // Convert numeric fields back to numbers
    const updatedDevice = result[0];
    return {
      ...updatedDevice,
      current_power: parseFloat(updatedDevice.current_power),
      daily_consumption: parseFloat(updatedDevice.daily_consumption)
    };
  } catch (error) {
    console.error('Device update failed:', error);
    throw error;
  }
};
