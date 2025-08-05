
import { db } from '../db';
import { devicesTable } from '../db/schema';
import { type Device } from '../schema';

export const getDevices = async (): Promise<Device[]> => {
  try {
    const results = await db.select()
      .from(devicesTable)
      .execute();

    // Convert numeric fields back to numbers
    return results.map(device => ({
      ...device,
      current_power: parseFloat(device.current_power),
      daily_consumption: parseFloat(device.daily_consumption)
    }));
  } catch (error) {
    console.error('Failed to fetch devices:', error);
    throw error;
  }
};
