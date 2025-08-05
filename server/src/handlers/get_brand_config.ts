
import { db } from '../db';
import { brandConfigTable } from '../db/schema';
import { type BrandConfig } from '../schema';

export const getBrandConfig = async (): Promise<BrandConfig | null> => {
  try {
    // Get the first (and presumably only) brand config record
    const results = await db.select()
      .from(brandConfigTable)
      .limit(1)
      .execute();

    if (results.length === 0) {
      return null;
    }

    const brandConfig = results[0];
    
    // Return the brand config (no numeric conversions needed for this table)
    return {
      id: brandConfig.id,
      name: brandConfig.name,
      logo_url: brandConfig.logo_url,
      primary_color: brandConfig.primary_color,
      secondary_color: brandConfig.secondary_color,
      font_family: brandConfig.font_family,
      created_at: brandConfig.created_at,
      updated_at: brandConfig.updated_at
    };
  } catch (error) {
    console.error('Brand config retrieval failed:', error);
    throw error;
  }
};
