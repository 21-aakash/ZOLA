import {
  parseAndValidateAnalysis,
  recomputeMealTotals,
  UnrecognizedFoodError,
} from '../src/lib/ai/mealAnalyzer';
import { computeDailyTotals } from '../src/lib/meals/mealService';
import type { MealWithItems } from '../src/lib/supabase/types';

describe('AI meal analyzer contract & totals', () => {
  it('validates structured JSON and recomputes totals from items', () => {
    const raw = JSON.stringify({
      title: 'Bread and eggs',
      items: [
        {
          name: 'Bread slices (4)',
          estimated_grams: 120,
          calories: 320,
          carbs_g: 60,
          protein_g: 10,
          fat_g: 4,
        },
        {
          name: 'Whole eggs (2)',
          estimated_grams: 100,
          calories: 155,
          carbs_g: 1.1,
          protein_g: 12.6,
          fat_g: 10.6,
        },
      ],
      // Intentionally mismatched totals to verify recomputeMealTotals fixes them
      totals: {
        estimated_grams: 0,
        calories: 0,
        carbs_g: 0,
        protein_g: 0,
        fat_g: 0,
      },
      nutrition_note: 'Balanced meal.',
      confidence: 'medium',
    });

    const result = parseAndValidateAnalysis(raw);
    expect(result.totals).toEqual({
      estimated_grams: 220,
      calories: 475,
      carbs_g: 61.1,
      protein_g: 22.6,
      fat_g: 14.6,
    });
  });

  it('throws UnrecognizedFoodError on 422 UNRECOGNIZED_FOOD payload', () => {
    expect(() =>
      parseAndValidateAnalysis({
        error: 'UNRECOGNIZED_FOOD',
        message: 'No food or drink found in this image.',
      }),
    ).toThrow(UnrecognizedFoodError);
  });

  it('rejects malformed or empty items payloads', () => {
    expect(() => parseAndValidateAnalysis({ title: 'Empty', items: [] })).toThrow();
    expect(() => parseAndValidateAnalysis('not json')).toThrow();
  });

  it('recomputes daily totals across multiple meals', () => {
    const meals: MealWithItems[] = [
      {
        id: '1',
        user_id: 'u1',
        log_date: '2026-12-08',
        input_type: 'text',
        raw_text: '2 banana',
        image_url: null,
        title: 'Bananas (2 pieces)',
        total_calories: 210,
        total_carbs_g: 54,
        total_protein_g: 3,
        total_fat_g: 1,
        nutrition_note: null,
        logged_at: '2026-12-08T11:15:00Z',
        meal_items: [],
      },
      {
        id: '2',
        user_id: 'u1',
        log_date: '2026-12-08',
        input_type: 'photo',
        raw_text: null,
        image_url: null,
        title: 'Veggie burger',
        total_calories: 350,
        total_carbs_g: 40,
        total_protein_g: 15,
        total_fat_g: 15,
        nutrition_note: null,
        logged_at: '2026-12-08T14:00:00Z',
        meal_items: [],
      },
    ];

    expect(computeDailyTotals(meals)).toEqual({
      calories: 560,
      carbs_g: 94,
      protein_g: 18,
      fat_g: 16,
    });

    expect(
      recomputeMealTotals([
        { name: 'Rice', estimated_grams: 150, calories: 195, carbs_g: 42, protein_g: 4, fat_g: 0.4 },
      ]).calories,
    ).toBe(195);
  });
});
