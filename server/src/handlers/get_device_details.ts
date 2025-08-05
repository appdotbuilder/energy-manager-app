
import { db } from '../db';
import { devicesTable } from '../db/schema';
import { type Device } from '../schema';
import { eq } from 'drizzle-orm';

export const getDeviceDetails = async (deviceId: number): Promise<Device | null> => {
  try {
    const results = await db.select()
      .from(devicesTable)
      .where(eq(devicesTable.id, deviceId))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const device = results[0];
    
    // Convert numeric fields back to numbers before returning
    return {
      ...device,
      current_power: parseFloat(device.current_power),
      daily_consumption: parseFloat(device.daily_consumption)
    };
  } catch (error) {
    console.error('Failed to fetch device details:', error);
    throw error;
  }
};
