
import { db } from '../db';
import { devicesTable, energyConsumptionTable } from '../db/schema';
import { type CostBreakdown } from '../schema';
import { eq, sum, sql } from 'drizzle-orm';

export const getCostBreakdown = async (): Promise<CostBreakdown> => {
  try {
    // Get device costs for the current month
    const deviceCostsQuery = await db
      .select({
        device_id: devicesTable.id,
        device_name: devicesTable.name,
        device_type: devicesTable.type,
        daily_cost: sql<string>`COALESCE(SUM(CASE WHEN DATE(${energyConsumptionTable.timestamp}) = CURRENT_DATE THEN ${energyConsumptionTable.cost} ELSE 0 END), 0)`,
        monthly_cost: sql<string>`COALESCE(SUM(CASE WHEN DATE_TRUNC('month', ${energyConsumptionTable.timestamp}) = DATE_TRUNC('month', CURRENT_DATE) THEN ${energyConsumptionTable.cost} ELSE 0 END), 0)`,
        total_monthly_cost: sql<string>`COALESCE(SUM(CASE WHEN DATE_TRUNC('month', ${energyConsumptionTable.timestamp}) = DATE_TRUNC('month', CURRENT_DATE) THEN ${energyConsumptionTable.cost} ELSE 0 END), 0)`
      })
      .from(devicesTable)
      .leftJoin(energyConsumptionTable, eq(devicesTable.id, energyConsumptionTable.device_id))
      .groupBy(devicesTable.id, devicesTable.name, devicesTable.type)
      .execute();

    // Calculate total monthly cost for percentage calculations
    const totalMonthlyCost = deviceCostsQuery.reduce((sum, device) => 
      sum + parseFloat(device.monthly_cost), 0
    );

    // Format device costs with percentage calculations
    const deviceCosts = deviceCostsQuery.map(device => ({
      device_id: device.device_id,
      device_name: device.device_name,
      device_type: device.device_type,
      daily_cost: parseFloat(device.daily_cost),
      monthly_cost: parseFloat(device.monthly_cost),
      percentage_of_total: totalMonthlyCost > 0 
        ? parseFloat(((parseFloat(device.monthly_cost) / totalMonthlyCost) * 100).toFixed(1))
        : 0
    }));

    // Get time-of-use costs (assuming peak hours are 9 AM to 9 PM)
    const timeOfUseCostsQuery = await db
      .select({
        peak_cost: sql<string>`COALESCE(SUM(CASE WHEN EXTRACT(HOUR FROM ${energyConsumptionTable.timestamp}) BETWEEN 9 AND 20 AND DATE_TRUNC('month', ${energyConsumptionTable.timestamp}) = DATE_TRUNC('month', CURRENT_DATE) THEN ${energyConsumptionTable.cost} ELSE 0 END), 0)`,
        off_peak_cost: sql<string>`COALESCE(SUM(CASE WHEN (EXTRACT(HOUR FROM ${energyConsumptionTable.timestamp}) < 9 OR EXTRACT(HOUR FROM ${energyConsumptionTable.timestamp}) > 20) AND DATE_TRUNC('month', ${energyConsumptionTable.timestamp}) = DATE_TRUNC('month', CURRENT_DATE) THEN ${energyConsumptionTable.cost} ELSE 0 END), 0)`
      })
      .from(energyConsumptionTable)
      .execute();

    const timeOfUseData = timeOfUseCostsQuery[0];
    const peakCost = parseFloat(timeOfUseData.peak_cost);
    const offPeakCost = parseFloat(timeOfUseData.off_peak_cost);
    const totalTimeOfUseCost = peakCost + offPeakCost;

    return {
      device_costs: deviceCosts,
      time_of_use_costs: {
        peak_hours_cost: peakCost,
        off_peak_hours_cost: offPeakCost,
        peak_percentage: totalTimeOfUseCost > 0 
          ? parseFloat(((peakCost / totalTimeOfUseCost) * 100).toFixed(1))
          : 0
      }
    };
  } catch (error) {
    console.error('Cost breakdown retrieval failed:', error);
    throw error;
  }
};
