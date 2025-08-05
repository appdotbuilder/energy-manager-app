
import { db } from '../db';
import { brandConfigTable } from '../db/schema';
import { type UpdateBrandConfigInput, type BrandConfig } from '../schema';
import { eq } from 'drizzle-orm';

export const updateBrandConfig = async (input: UpdateBrandConfigInput): Promise<BrandConfig> => {
  try {
    // Check if brand config exists
    const existing = await db.select()
      .from(brandConfigTable)
      .where(eq(brandConfigTable.id, input.id))
      .execute();

    if (existing.length === 0) {
      throw new Error(`Brand config with id ${input.id} not found`);
    }

    // Build update object with only provided fields
    const updateData: Partial<typeof brandConfigTable.$inferInsert> = {
      updated_at: new Date()
    };

    if (input.name !== undefined) {
      updateData.name = input.name;
    }
    if (input.logo_url !== undefined) {
      updateData.logo_url = input.logo_url;
    }
    if (input.primary_color !== undefined) {
      updateData.primary_color = input.primary_color;
    }
    if (input.secondary_color !== undefined) {
      updateData.secondary_color = input.secondary_color;
    }
    if (input.font_family !== undefined) {
      updateData.font_family = input.font_family;
    }

    // Update brand config
    const result = await db.update(brandConfigTable)
      .set(updateData)
      .where(eq(brandConfigTable.id, input.id))
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Brand config update failed:', error);
    throw error;
  }
};
