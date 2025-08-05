
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { brandConfigTable } from '../db/schema';
import { type UpdateBrandConfigInput } from '../schema';
import { updateBrandConfig } from '../handlers/update_brand_config';
import { eq } from 'drizzle-orm';

describe('updateBrandConfig', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let brandConfigId: number;

  beforeEach(async () => {
    // Create a brand config to update
    const result = await db.insert(brandConfigTable)
      .values({
        name: 'Original Brand',
        logo_url: 'https://original.com/logo.png',
        primary_color: '#000000',
        secondary_color: '#ffffff',
        font_family: 'Arial'
      })
      .returning()
      .execute();

    brandConfigId = result[0].id;
  });

  it('should update brand config with all fields', async () => {
    const input: UpdateBrandConfigInput = {
      id: brandConfigId,
      name: 'Updated Brand',
      logo_url: 'https://updated.com/logo.png',
      primary_color: '#2563eb',
      secondary_color: '#64748b',
      font_family: 'Inter'
    };

    const result = await updateBrandConfig(input);

    expect(result.id).toEqual(brandConfigId);
    expect(result.name).toEqual('Updated Brand');
    expect(result.logo_url).toEqual('https://updated.com/logo.png');
    expect(result.primary_color).toEqual('#2563eb');
    expect(result.secondary_color).toEqual('#64748b');
    expect(result.font_family).toEqual('Inter');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update brand config with partial fields', async () => {
    const input: UpdateBrandConfigInput = {
      id: brandConfigId,
      name: 'Partially Updated Brand',
      primary_color: '#ff0000'
    };

    const result = await updateBrandConfig(input);

    expect(result.id).toEqual(brandConfigId);
    expect(result.name).toEqual('Partially Updated Brand');
    expect(result.logo_url).toEqual('https://original.com/logo.png'); // unchanged
    expect(result.primary_color).toEqual('#ff0000');
    expect(result.secondary_color).toEqual('#ffffff'); // unchanged
    expect(result.font_family).toEqual('Arial'); // unchanged
  });

  it('should handle null logo_url update', async () => {
    const input: UpdateBrandConfigInput = {
      id: brandConfigId,
      logo_url: null
    };

    const result = await updateBrandConfig(input);

    expect(result.id).toEqual(brandConfigId);
    expect(result.logo_url).toBeNull();
    expect(result.name).toEqual('Original Brand'); // unchanged
  });

  it('should save updated brand config to database', async () => {
    const input: UpdateBrandConfigInput = {
      id: brandConfigId,
      name: 'Database Test Brand',
      primary_color: '#123456'
    };

    await updateBrandConfig(input);

    const brandConfigs = await db.select()
      .from(brandConfigTable)
      .where(eq(brandConfigTable.id, brandConfigId))
      .execute();

    expect(brandConfigs).toHaveLength(1);
    expect(brandConfigs[0].name).toEqual('Database Test Brand');
    expect(brandConfigs[0].primary_color).toEqual('#123456');
    expect(brandConfigs[0].secondary_color).toEqual('#ffffff'); // unchanged
  });

  it('should throw error for non-existent brand config', async () => {
    const input: UpdateBrandConfigInput = {
      id: 99999,
      name: 'Non-existent Brand'
    };

    expect(updateBrandConfig(input)).rejects.toThrow(/not found/i);
  });

  it('should update timestamp on update', async () => {
    const originalConfig = await db.select()
      .from(brandConfigTable)
      .where(eq(brandConfigTable.id, brandConfigId))
      .execute();

    const originalUpdatedAt = originalConfig[0].updated_at;

    // Wait a small amount to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const input: UpdateBrandConfigInput = {
      id: brandConfigId,
      name: 'Timestamp Test'
    };

    const result = await updateBrandConfig(input);

    expect(result.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });
});
