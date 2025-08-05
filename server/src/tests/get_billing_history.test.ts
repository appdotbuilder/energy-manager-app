
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { billingPeriodsTable } from '../db/schema';
import { getBillingHistory } from '../handlers/get_billing_history';

// Test billing period data - using precision that matches database schema
const testPeriods = [
  {
    start_date: new Date('2024-03-01'),
    end_date: new Date('2024-03-31'),
    total_consumption: 987.3456, // 4 decimal places - matches schema
    total_cost: 296.19, // 2 decimal places - matches schema
    average_daily_cost: 9.55, // 2 decimal places - matches schema
    peak_demand: 8.23 // 2 decimal places - matches schema precision
  },
  {
    start_date: new Date('2024-02-01'),
    end_date: new Date('2024-02-29'),
    total_consumption: 1123.7891, // 4 decimal places - matches schema
    total_cost: 337.11, // 2 decimal places - matches schema
    average_daily_cost: 10.87, // 2 decimal places - matches schema
    peak_demand: 9.12 // 2 decimal places - matches schema precision
  },
  {
    start_date: new Date('2024-01-01'),
    end_date: new Date('2024-01-31'),
    total_consumption: 856.2345, // 4 decimal places - matches schema
    total_cost: 256.87, // 2 decimal places - matches schema
    average_daily_cost: 8.28, // 2 decimal places - matches schema
    peak_demand: 7.56 // 2 decimal places - matches schema precision
  }
];

describe('getBillingHistory', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty history when no periods exist', async () => {
    const result = await getBillingHistory();

    expect(result.billing_periods).toHaveLength(0);
    expect(result.total_periods).toEqual(0);
  });

  it('should return all billing periods ordered by start_date desc', async () => {
    // Insert test periods
    await db.insert(billingPeriodsTable)
      .values(testPeriods.map(period => ({
        ...period,
        total_consumption: period.total_consumption.toString(),
        total_cost: period.total_cost.toString(),
        average_daily_cost: period.average_daily_cost.toString(),
        peak_demand: period.peak_demand.toString()
      })))
      .execute();

    const result = await getBillingHistory();

    expect(result.billing_periods).toHaveLength(3);
    expect(result.total_periods).toEqual(3);

    // Verify ordering (most recent first)
    expect(result.billing_periods[0].start_date).toEqual(new Date('2024-03-01'));
    expect(result.billing_periods[1].start_date).toEqual(new Date('2024-02-01'));
    expect(result.billing_periods[2].start_date).toEqual(new Date('2024-01-01'));

    // Verify numeric conversions
    expect(typeof result.billing_periods[0].total_consumption).toBe('number');
    expect(typeof result.billing_periods[0].total_cost).toBe('number');
    expect(typeof result.billing_periods[0].average_daily_cost).toBe('number');
    expect(typeof result.billing_periods[0].peak_demand).toBe('number');

    // Verify precision matches database schema constraints
    expect(result.billing_periods[0].total_consumption).toEqual(987.3456); // 4 decimal places
    expect(result.billing_periods[0].total_cost).toEqual(296.19); // 2 decimal places
    expect(result.billing_periods[0].peak_demand).toEqual(8.23); // 2 decimal places (truncated by DB)
  });

  it('should respect limit parameter', async () => {
    // Insert test periods
    await db.insert(billingPeriodsTable)
      .values(testPeriods.map(period => ({
        ...period,
        total_consumption: period.total_consumption.toString(),
        total_cost: period.total_cost.toString(),
        average_daily_cost: period.average_daily_cost.toString(),
        peak_demand: period.peak_demand.toString()
      })))
      .execute();

    const result = await getBillingHistory(2);

    expect(result.billing_periods).toHaveLength(2);
    expect(result.total_periods).toEqual(3); // Total count should still be 3

    // Should return the 2 most recent periods
    expect(result.billing_periods[0].start_date).toEqual(new Date('2024-03-01'));
    expect(result.billing_periods[1].start_date).toEqual(new Date('2024-02-01'));
  });

  it('should handle limit of 0', async () => {
    // Insert test periods
    await db.insert(billingPeriodsTable)
      .values(testPeriods.map(period => ({
        ...period,
        total_consumption: period.total_consumption.toString(),
        total_cost: period.total_cost.toString(),
        average_daily_cost: period.average_daily_cost.toString(),
        peak_demand: period.peak_demand.toString()
      })))
      .execute();

    const result = await getBillingHistory(0);

    expect(result.billing_periods).toHaveLength(0);
    expect(result.total_periods).toEqual(3);
  });

  it('should return all periods when limit exceeds total count', async () => {
    // Insert only 2 periods
    await db.insert(billingPeriodsTable)
      .values(testPeriods.slice(0, 2).map(period => ({
        ...period,
        total_consumption: period.total_consumption.toString(),
        total_cost: period.total_cost.toString(),
        average_daily_cost: period.average_daily_cost.toString(),
        peak_demand: period.peak_demand.toString()
      })))
      .execute();

    const result = await getBillingHistory(5);

    expect(result.billing_periods).toHaveLength(2);
    expect(result.total_periods).toEqual(2);
  });

  it('should include all required fields in response', async () => {
    // Insert one test period
    await db.insert(billingPeriodsTable)
      .values({
        ...testPeriods[0],
        total_consumption: testPeriods[0].total_consumption.toString(),
        total_cost: testPeriods[0].total_cost.toString(),
        average_daily_cost: testPeriods[0].average_daily_cost.toString(),
        peak_demand: testPeriods[0].peak_demand.toString()
      })
      .execute();

    const result = await getBillingHistory();

    const period = result.billing_periods[0];
    expect(period.id).toBeDefined();
    expect(period.start_date).toBeInstanceOf(Date);
    expect(period.end_date).toBeInstanceOf(Date);
    expect(period.total_consumption).toEqual(987.3456); // 4 decimal places preserved
    expect(period.total_cost).toEqual(296.19); // 2 decimal places
    expect(period.average_daily_cost).toEqual(9.55); // 2 decimal places
    expect(period.peak_demand).toEqual(8.23); // 2 decimal places (DB constraint)
    expect(period.created_at).toBeInstanceOf(Date);
  });
});
