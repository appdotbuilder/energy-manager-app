
import { db } from '../db';
import { billingPeriodsTable } from '../db/schema';
import { type BillingPeriod } from '../schema';
import { desc } from 'drizzle-orm';

export const getBillingSummary = async (): Promise<BillingPeriod | null> => {
  try {
    // Get the most recent billing period
    const result = await db.select()
      .from(billingPeriodsTable)
      .orderBy(desc(billingPeriodsTable.end_date))
      .limit(1)
      .execute();

    if (result.length === 0) {
      return null;
    }

    const billing = result[0];
    
    // Convert numeric fields back to numbers
    return {
      ...billing,
      total_consumption: parseFloat(billing.total_consumption),
      total_cost: parseFloat(billing.total_cost),
      average_daily_cost: parseFloat(billing.average_daily_cost),
      peak_demand: parseFloat(billing.peak_demand)
    };
  } catch (error) {
    console.error('Billing summary fetch failed:', error);
    throw error;
  }
};
