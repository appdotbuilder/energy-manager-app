
import { db } from '../db';
import { billingPeriodsTable } from '../db/schema';
import { type BillingHistory } from '../schema';
import { desc } from 'drizzle-orm';

export const getBillingHistory = async (limit?: number): Promise<BillingHistory> => {
  try {
    // Build base query
    const baseQuery = db.select()
      .from(billingPeriodsTable)
      .orderBy(desc(billingPeriodsTable.start_date));

    // Execute with or without limit
    const periods = limit !== undefined 
      ? await baseQuery.limit(limit).execute()
      : await baseQuery.execute();

    // Convert numeric fields back to numbers
    const billingPeriods = periods.map(period => ({
      ...period,
      total_consumption: parseFloat(period.total_consumption),
      total_cost: parseFloat(period.total_cost),
      average_daily_cost: parseFloat(period.average_daily_cost),
      peak_demand: parseFloat(period.peak_demand)
    }));

    // Get total count for pagination info
    const totalCountResult = await db.select({ count: billingPeriodsTable.id })
      .from(billingPeriodsTable)
      .execute();
    
    const totalPeriods = totalCountResult.length;

    return {
      billing_periods: billingPeriods,
      total_periods: totalPeriods
    };
  } catch (error) {
    console.error('Failed to fetch billing history:', error);
    throw error;
  }
};
