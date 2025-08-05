
import { db } from '../db';
import { devicesTable } from '../db/schema';
import { type DeviceSummary } from '../schema';
import { eq, and, gte, count, not } from 'drizzle-orm';

export const getDeviceSummary = async (): Promise<DeviceSummary> => {
  try {
    // Get total device count
    const totalResult = await db.select({ count: count() })
      .from(devicesTable)
      .execute();
    
    const total_devices = totalResult[0]?.count || 0;

    // Get online devices count (all statuses except OFFLINE)
    const onlineResult = await db.select({ count: count() })
      .from(devicesTable)
      .where(not(eq(devicesTable.status, 'OFFLINE')))
      .execute();
    
    const online_devices = onlineResult[0]?.count || 0;

    // Get offline devices count
    const offlineResult = await db.select({ count: count() })
      .from(devicesTable)
      .where(eq(devicesTable.status, 'OFFLINE'))
      .execute();
    
    const offline_devices = offlineResult[0]?.count || 0;

    // Get high consumption devices count (current_power >= 1000 watts)
    const highConsumptionResult = await db.select({ count: count() })
      .from(devicesTable)
      .where(gte(devicesTable.current_power, '1000'))
      .execute();
    
    const high_consumption_devices = highConsumptionResult[0]?.count || 0;

    // Get controllable devices count
    const controllableResult = await db.select({ count: count() })
      .from(devicesTable)
      .where(eq(devicesTable.is_controllable, true))
      .execute();
    
    const controllable_devices = controllableResult[0]?.count || 0;

    return {
      total_devices,
      online_devices,
      offline_devices,
      high_consumption_devices,
      controllable_devices
    };
  } catch (error) {
    console.error('Device summary retrieval failed:', error);
    throw error;
  }
};
