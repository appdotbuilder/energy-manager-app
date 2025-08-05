
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { billingPeriodsTable } from '../db/schema';
import { getBillingSummary } from '../handlers/get_billing_summary';

describe('getBillingSummary', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return null when no billing periods exist', async () => {
    const result = await getBillingSummary();
    expect(result).toBeNull();
  });

  it('should return the most recent billing period', async () => {
    // Create test billing periods
    await db.insert(billingPeriodsTable).values([
      {
        start_date: new Date('2024-01-01'),
        end_date: new Date('2024-01-31'),
        total_consumption: '987.3456',
        total_cost: '296.19',
        average_daily_cost: '9.55',
        peak_demand: '8.20'
      },
      {
        start_date: new Date('2024-02-01'),
        end_date: new Date('2024-02-29'),
        total_consumption: '1105.7890',
        total_cost: '331.74',
        average_daily_cost: '11.44',
        peak_demand: '9.15'
      }
    ]).execute();

    const result = await getBillingSummary();

    expect(result).toBeDefined();
    expect(result!.start_date).toEqual(new Date('2024-02-01'));
    expect(result!.end_date).toEqual(new Date('2024-02-29'));
    expect(result!.total_consumption).toEqual(1105.7890);
    expect(result!.total_cost).toEqual(331.74);
    expect(result!.average_daily_cost).toEqual(11.44);
    expect(result!.peak_demand).toEqual(9.15);
    expect(result!.id).toBeDefined();
    expect(result!.created_at).toBeInstanceOf(Date);
  });

  it('should convert numeric fields correctly', async () => {
    // Create billing period with numeric values
    await db.insert(billingPeriodsTable).values({
      start_date: new Date('2024-03-01'),
      end_date: new Date('2024-03-31'),
      total_consumption: '500.1234',
      total_cost: '150.50',
      average_daily_cost: '4.85',
      peak_demand: '6.75'
    }).execute();

    const result = await getBillingSummary();

    expect(result).toBeDefined();
    expect(typeof result!.total_consumption).toBe('number');
    expect(typeof result!.total_cost).toBe('number');
    expect(typeof result!.average_daily_cost).toBe('number');
    expect(typeof result!.peak_demand).toBe('number');
    expect(result!.total_consumption).toEqual(500.1234);
    expect(result!.total_cost).toEqual(150.50);
    expect(result!.average_daily_cost).toEqual(4.85);
    expect(result!.peak_demand).toEqual(6.75);
  });

  it('should return most recent by end_date when multiple periods exist', async () => {
    // Create billing periods in non-chronological order
    await db.insert(billingPeriodsTable).values([
      {
        start_date: new Date('2024-03-01'),
        end_date: new Date('2024-03-31'),
        total_consumption: '600.0000',
        total_cost: '180.00',
        average_daily_cost: '5.81',
        peak_demand: '7.50'
      },
      {
        start_date: new Date('2024-01-01'),
        end_date: new Date('2024-01-31'),
        total_consumption: '800.0000',
        total_cost: '240.00',
        average_daily_cost: '7.74',
        peak_demand: '8.00'
      },
      {
        start_date: new Date('2024-02-01'),
        end_date: new Date('2024-02-29'),
        total_consumption: '700.0000',
        total_cost: '210.00',
        average_daily_cost: '7.24',
        peak_demand: '7.75'
      }
    ]).execute();

    const result = await getBillingSummary();

    expect(result).toBeDefined();
    expect(result!.end_date).toEqual(new Date('2024-03-31'));
    expect(result!.total_consumption).toEqual(600.0000);
    expect(result!.total_cost).toEqual(180.00);
  });
});
