
import { db } from '../db';
import { devicesTable, energyConsumptionTable } from '../db/schema';
import { type UrgentAction } from '../schema';
import { eq, desc, gte, and } from 'drizzle-orm';

export const getUrgentActions = async (): Promise<UrgentAction[]> => {
  try {
    const actions: UrgentAction[] = [];
    const currentTime = new Date();
    const oneHourAgo = new Date(currentTime.getTime() - 60 * 60 * 1000);

    // Get all devices
    const devices = await db.select()
      .from(devicesTable)
      .execute();

    // Check for offline devices
    const offlineDevices = devices.filter(device => device.status === 'OFFLINE');
    for (const device of offlineDevices) {
      actions.push({
        device_id: device.id,
        device_name: device.name,
        device_type: device.type,
        action_type: 'offline',
        message: `${device.name} is offline and may need attention`,
        priority: 'HIGH',
        created_at: currentTime
      });
    }

    // Check for EV chargers that are charging
    const chargingDevices = devices.filter(device => 
      device.type === 'EV_CHARGER' && device.status === 'CHARGING'
    );
    for (const device of chargingDevices) {
      const currentPower = parseFloat(device.current_power);
      if (currentPower > 5000) { // High power charging
        actions.push({
          device_id: device.id,
          device_name: device.name,
          device_type: device.type,
          action_type: 'high_power_charging',
          message: `${device.name} is charging at high power (${(currentPower / 1000).toFixed(1)}kW)`,
          priority: 'MEDIUM',
          created_at: currentTime
        });
      }
    }

    // Check for high consumption devices in the past hour
    const recentConsumption = await db.select()
      .from(energyConsumptionTable)
      .where(gte(energyConsumptionTable.timestamp, oneHourAgo))
      .orderBy(desc(energyConsumptionTable.power_consumption))
      .limit(5)
      .execute();

    for (const consumption of recentConsumption) {
      const powerConsumption = parseFloat(consumption.power_consumption);
      if (powerConsumption > 3000 && consumption.device_id) { // High consumption threshold
        const device = devices.find(d => d.id === consumption.device_id);
        if (device) {
          actions.push({
            device_id: device.id,
            device_name: device.name,
            device_type: device.type,
            action_type: 'high_consumption',
            message: `${device.name} consuming ${(powerConsumption / 1000).toFixed(1)}kW - above normal usage`,
            priority: 'MEDIUM',
            created_at: currentTime
          });
        }
      }
    }

    // Check for HVAC systems with extreme temperatures
    const hvacDevices = devices.filter(device => device.type === 'HVAC');
    for (const device of hvacDevices) {
      const currentPower = parseFloat(device.current_power);
      if (device.status === 'HEATING' && currentPower > 4000) {
        actions.push({
          device_id: device.id,
          device_name: device.name,
          device_type: device.type,
          action_type: 'high_heating_demand',
          message: `${device.name} working hard to heat - consider adjusting thermostat`,
          priority: 'LOW',
          created_at: currentTime
        });
      } else if (device.status === 'COOLING' && currentPower > 4000) {
        actions.push({
          device_id: device.id,
          device_name: device.name,
          device_type: device.type,
          action_type: 'high_cooling_demand',
          message: `${device.name} working hard to cool - consider adjusting thermostat`,
          priority: 'LOW',
          created_at: currentTime
        });
      }
    }

    // Sort by priority (CRITICAL > HIGH > MEDIUM > LOW) and limit results
    const priorityOrder = { 'CRITICAL': 4, 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
    return actions
      .sort((a, b) => (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0))
      .slice(0, 10); // Limit to top 10 urgent actions

  } catch (error) {
    console.error('Failed to get urgent actions:', error);
    throw error;
  }
};
