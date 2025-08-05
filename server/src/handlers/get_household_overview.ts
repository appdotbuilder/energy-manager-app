
import { db } from '../db';
import { devicesTable, energyConsumptionTable, billingPeriodsTable } from '../db/schema';
import { type HouseholdEnergyOverview } from '../schema';
import { sql, sum, max, gte, and, between } from 'drizzle-orm';

export const getHouseholdOverview = async (): Promise<HouseholdEnergyOverview> => {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);
    
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(monthStart);
    monthEnd.setMonth(monthEnd.getMonth() + 1);

    // Get current total power consumption from all online devices
    const currentPowerResult = await db.select({
      total_power: sum(devicesTable.current_power)
    })
    .from(devicesTable)
    .where(sql`${devicesTable.status} != 'OFFLINE'`)
    .execute();

    const current_power = parseFloat(currentPowerResult[0]?.total_power || '0');

    // Get today's energy consumption data
    const todayConsumptionResult = await db.select({
      total_consumption: sum(energyConsumptionTable.energy_consumed),
      total_cost: sum(energyConsumptionTable.cost),
      peak_power: max(energyConsumptionTable.power_consumption)
    })
    .from(energyConsumptionTable)
    .where(
      and(
        gte(energyConsumptionTable.timestamp, todayStart),
        sql`${energyConsumptionTable.timestamp} < ${todayEnd}`
      )
    )
    .execute();

    const daily_consumption = parseFloat(todayConsumptionResult[0]?.total_consumption || '0');
    const daily_cost = parseFloat(todayConsumptionResult[0]?.total_cost || '0');
    const peak_demand_today = parseFloat(todayConsumptionResult[0]?.peak_power || '0') / 1000; // Convert watts to kW

    // Get this month's energy consumption data
    const monthlyConsumptionResult = await db.select({
      total_consumption: sum(energyConsumptionTable.energy_consumed),
      total_cost: sum(energyConsumptionTable.cost)
    })
    .from(energyConsumptionTable)
    .where(
      and(
        gte(energyConsumptionTable.timestamp, monthStart),
        sql`${energyConsumptionTable.timestamp} < ${monthEnd}`
      )
    )
    .execute();

    const monthly_consumption = parseFloat(monthlyConsumptionResult[0]?.total_consumption || '0');
    const monthly_cost = parseFloat(monthlyConsumptionResult[0]?.total_cost || '0');

    // Get today's solar generation (negative consumption from solar panels)
    const solarGenerationResult = await db.select({
      total_generation: sum(energyConsumptionTable.energy_consumed)
    })
    .from(energyConsumptionTable)
    .innerJoin(devicesTable, sql`${energyConsumptionTable.device_id} = ${devicesTable.id}`)
    .where(
      and(
        sql`${devicesTable.type} = 'SOLAR_PANEL'`,
        gte(energyConsumptionTable.timestamp, todayStart),
        sql`${energyConsumptionTable.timestamp} < ${todayEnd}`
      )
    )
    .execute();

    // Solar generation is typically recorded as negative consumption, so we negate it
    const generated_today = Math.abs(parseFloat(solarGenerationResult[0]?.total_generation || '0'));

    // Get battery level from the most recent battery device
    const batteryResult = await db.select({
      current_power: devicesTable.current_power
    })
    .from(devicesTable)
    .where(sql`${devicesTable.type} = 'BATTERY'`)
    .orderBy(sql`${devicesTable.last_seen} DESC`)
    .limit(1)
    .execute();

    // For battery level, we'll use a simple heuristic based on current power
    // In a real system, this would be a dedicated battery_level field
    let battery_level = null;
    if (batteryResult.length > 0) {
      const batteryPower = parseFloat(batteryResult[0].current_power);
      // Simple heuristic: assume 100kW = 100% charge capacity
      battery_level = Math.min(100, Math.max(0, (batteryPower / 1000) * 100));
    }

    return {
      current_power,
      daily_consumption,
      daily_cost,
      monthly_consumption,
      monthly_cost,
      peak_demand_today,
      generated_today,
      battery_level
    };
  } catch (error) {
    console.error('Household overview fetch failed:', error);
    throw error;
  }
};
