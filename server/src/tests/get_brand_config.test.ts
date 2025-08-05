
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { brandConfigTable } from '../db/schema';
import { getBrandConfig } from '../handlers/get_brand_config';

describe('getBrandConfig', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return null when no brand config exists', async () => {
    const result = await getBrandConfig();
    expect(result).toBeNull();
  });

  it('should return brand config when one exists', async () => {
    // Create a test brand config
    await db.insert(brandConfigTable)
      .values({
        name: 'Test Energy Co',
        logo_url: 'https://example.com/test-logo.png',
        primary_color: '#ff6b35',
        secondary_color: '#2c3e50',
        font_family: 'Roboto'
      })
      .execute();

    const result = await getBrandConfig();

    expect(result).not.toBeNull();
    expect(result!.name).toEqual('Test Energy Co');
    expect(result!.logo_url).toEqual('https://example.com/test-logo.png');
    expect(result!.primary_color).toEqual('#ff6b35');
    expect(result!.secondary_color).toEqual('#2c3e50');
    expect(result!.font_family).toEqual('Roboto');
    expect(result!.id).toBeDefined();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return only the first brand config when multiple exist', async () => {
    // Create multiple brand configs
    await db.insert(brandConfigTable)
      .values([
        {
          name: 'First Energy Co',
          logo_url: 'https://example.com/first-logo.png',
          primary_color: '#ff6b35',
          secondary_color: '#2c3e50',
          font_family: 'Roboto'
        },
        {
          name: 'Second Energy Co',
          logo_url: 'https://example.com/second-logo.png',
          primary_color: '#2563eb',
          secondary_color: '#64748b',
          font_family: 'Inter'
        }
      ])
      .execute();

    const result = await getBrandConfig();

    expect(result).not.toBeNull();
    expect(result!.name).toEqual('First Energy Co');
    expect(result!.logo_url).toEqual('https://example.com/first-logo.png');
  });

  it('should handle null logo_url correctly', async () => {
    // Create brand config with null logo_url
    await db.insert(brandConfigTable)
      .values({
        name: 'No Logo Co',
        logo_url: null,
        primary_color: '#ff6b35',
        secondary_color: '#2c3e50',
        font_family: 'Arial'
      })
      .execute();

    const result = await getBrandConfig();

    expect(result).not.toBeNull();
    expect(result!.name).toEqual('No Logo Co');
    expect(result!.logo_url).toBeNull();
    expect(result!.primary_color).toEqual('#ff6b35');
  });
});
