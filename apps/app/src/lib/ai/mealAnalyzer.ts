import { z } from 'zod';
import { getSupabaseClient } from '../supabase/client';

export const AnalyzedMealItemSchema = z.object({
  name: z.string().min(1),
  estimated_grams: z.number().min(0),
  calories: z.number().int().min(0),
  carbs_g: z.number().min(0),
  protein_g: z.number().min(0),
  fat_g: z.number().min(0),
});

export const MealTotalsSchema = z.object({
  estimated_grams: z.number().min(0),
  calories: z.number().int().min(0),
  carbs_g: z.number().min(0),
  protein_g: z.number().min(0),
  fat_g: z.number().min(0),
});

export const AnalyzeMealResponseSchema = z.object({
  title: z.string().min(1),
  items: z.array(AnalyzedMealItemSchema).min(1),
  totals: MealTotalsSchema,
  nutrition_note: z.string().nullable().optional(),
  confidence: z.enum(['low', 'medium', 'high']).default('medium'),
});

export type AnalyzedMealItem = z.infer<typeof AnalyzedMealItemSchema>;
export type MealTotals = z.infer<typeof MealTotalsSchema>;
export type AnalyzeMealResponse = z.infer<typeof AnalyzeMealResponseSchema>;

export interface AnalyzeMealRequest {
  input_type: 'text' | 'photo';
  text?: string;
  image_base64?: string;
  mime_type?: string;
}

export class UnrecognizedFoodError extends Error {
  constructor(message = 'No food or drink found in this input.') {
    super(message);
    this.name = 'UnrecognizedFoodError';
  }
}

function roundOne(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Recomputes meal totals deterministically from itemized entries.
 */
export function recomputeMealTotals(items: AnalyzedMealItem[]): MealTotals {
  return items.reduce<MealTotals>(
    (acc, item) => ({
      estimated_grams: roundOne(acc.estimated_grams + item.estimated_grams),
      calories: acc.calories + Math.round(item.calories),
      carbs_g: roundOne(acc.carbs_g + item.carbs_g),
      protein_g: roundOne(acc.protein_g + item.protein_g),
      fat_g: roundOne(acc.fat_g + item.fat_g),
    }),
    { estimated_grams: 0, calories: 0, carbs_g: 0, protein_g: 0, fat_g: 0 },
  );
}

/**
 * Validates raw AI JSON payload and guarantees `totals` matches `items`.
 */
export function parseAndValidateAnalysis(raw: unknown): AnalyzeMealResponse {
  const obj = typeof raw === 'string' ? (JSON.parse(raw) as unknown) : raw;
  if (
    obj &&
    typeof obj === 'object' &&
    'error' in obj &&
    (obj as { error?: string }).error === 'UNRECOGNIZED_FOOD'
  ) {
    const msg = (obj as { message?: string }).message;
    throw new UnrecognizedFoodError(msg);
  }

  const parsed = AnalyzeMealResponseSchema.parse(obj);
  return {
    ...parsed,
    totals: recomputeMealTotals(parsed.items),
  };
}

export async function analyzeMeal(
  request: AnalyzeMealRequest,
): Promise<AnalyzeMealResponse> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.functions.invoke('analyze-meal', {
    body: request,
  });

  if (error) {
    if (error.message?.includes('422') || error.message?.includes('UNRECOGNIZED_FOOD')) {
      throw new UnrecognizedFoodError();
    }
    throw error;
  }

  return parseAndValidateAnalysis(data);
}
