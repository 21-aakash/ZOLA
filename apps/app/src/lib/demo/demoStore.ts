import type { AnalyzeMealRequest, AnalyzeMealResponse, AnalyzedMealItem } from '../ai/mealAnalyzer';
import type { CreateMealInput } from '../meals/mealService';
import type { UserProfileInput } from '../profile/profileService';
import type { MealWithItems, UserProfileRow } from '../supabase/types';

function isoOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

export function isDemoMode(): boolean {
  if (import.meta.env.VITE_DEMO_MODE === 'true') return true;
  try {
    return localStorage.getItem('zola_demo_mode') === 'true';
  } catch {
    return false;
  }
}

export function setDemoMode(enabled: boolean): void {
  try {
    if (enabled) localStorage.setItem('zola_demo_mode', 'true');
    else localStorage.removeItem('zola_demo_mode');
  } catch {
    // ignore
  }
}

export const DEMO_USER = {
  id: 'demo-user-1',
  email: 'aakash@zola.app',
  full_name: 'Aakash Tembhare',
};

let demoProfile: UserProfileRow = {
  user_id: DEMO_USER.id,
  full_name: 'Aakash Tembhare',
  sex: 'male',
  age: 25,
  height_cm: 170,
  weight_kg: 60,
  activity_level: 'moderate',
  goal: 'maintain',
  target_calories: 2391,
  target_carbs_g: 299,
  target_protein_g: 149,
  target_fat_g: 66,
  updated_at: new Date().toISOString(),
};

let demoMeals: MealWithItems[] = [
  {
    id: 'demo-meal-1',
    user_id: DEMO_USER.id,
    log_date: isoOffset(0),
    input_type: 'text',
    raw_text: '2 banana',
    image_url: null,
    title: 'Bananas (2 pieces)',
    total_calories: 210,
    total_carbs_g: 54,
    total_protein_g: 3,
    total_fat_g: 1,
    nutrition_note: 'Quick natural carbohydrates and potassium.',
    logged_at: new Date().toISOString(),
    meal_items: [
      {
        id: 'demo-item-1',
        meal_id: 'demo-meal-1',
        name: 'Bananas (2 pieces)',
        estimated_grams: 236,
        calories: 210,
        carbs_g: 54,
        protein_g: 3,
        fat_g: 1,
      },
    ],
  },
  {
    id: 'demo-meal-2',
    user_id: DEMO_USER.id,
    log_date: isoOffset(0),
    input_type: 'text',
    raw_text: 'paneer bhurji, 3 phulka and cucumber salad',
    image_url: null,
    title: 'Paneer bhurji & 3 phulka',
    total_calories: 560,
    total_carbs_g: 58,
    total_protein_g: 29,
    total_fat_g: 22,
    nutrition_note: 'High-protein home-cooked meal with balanced complex carbs.',
    logged_at: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    meal_items: [
      {
        id: 'demo-item-2',
        meal_id: 'demo-meal-2',
        name: 'Paneer bhurji (150g)',
        estimated_grams: 150,
        calories: 320,
        carbs_g: 8,
        protein_g: 21,
        fat_g: 21,
      },
      {
        id: 'demo-item-3',
        meal_id: 'demo-meal-2',
        name: 'Whole wheat phulka (3)',
        estimated_grams: 105,
        calories: 220,
        carbs_g: 46,
        protein_g: 7,
        fat_g: 1,
      },
      {
        id: 'demo-item-4',
        meal_id: 'demo-meal-2',
        name: 'Cucumber salad',
        estimated_grams: 100,
        calories: 20,
        carbs_g: 4,
        protein_g: 1,
        fat_g: 0,
      },
    ],
  },
  {
    id: 'demo-meal-3',
    user_id: DEMO_USER.id,
    log_date: isoOffset(-1),
    input_type: 'photo',
    raw_text: null,
    image_url: null,
    title: 'Veggie burger',
    total_calories: 350,
    total_carbs_g: 40,
    total_protein_g: 15,
    total_fat_g: 15,
    nutrition_note: 'Plant-based patty with whole grain bun.',
    logged_at: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
    meal_items: [
      {
        id: 'demo-item-5',
        meal_id: 'demo-meal-3',
        name: 'Veggie burger',
        estimated_grams: 250,
        calories: 350,
        carbs_g: 40,
        protein_g: 15,
        fat_g: 15,
      },
    ],
  },
];

export function demoGetProfile(): UserProfileRow {
  return demoProfile;
}

export function demoUpsertProfile(input: UserProfileInput): UserProfileRow {
  demoProfile = {
    ...demoProfile,
    ...input,
    updated_at: new Date().toISOString(),
  };
  return demoProfile;
}

export function demoGetMealsByDate(logDate: string): MealWithItems[] {
  return demoMeals.filter((m) => m.log_date === logDate);
}

export function demoGetLoggedDatesForMonth(yearMonth: string): string[] {
  return Array.from(
    new Set(demoMeals.filter((m) => m.log_date.startsWith(yearMonth)).map((m) => m.log_date)),
  );
}

export function demoCreateMeal(input: CreateMealInput): MealWithItems {
  const id = `demo-meal-${Date.now()}`;
  const totals = input.items.reduce(
    (acc, it) => ({
      calories: acc.calories + it.calories,
      carbs_g: Math.round((acc.carbs_g + it.carbs_g) * 10) / 10,
      protein_g: Math.round((acc.protein_g + it.protein_g) * 10) / 10,
      fat_g: Math.round((acc.fat_g + it.fat_g) * 10) / 10,
    }),
    { calories: 0, carbs_g: 0, protein_g: 0, fat_g: 0 },
  );

  const meal: MealWithItems = {
    id,
    user_id: DEMO_USER.id,
    log_date: input.log_date,
    input_type: input.input_type,
    raw_text: input.raw_text ?? null,
    image_url: input.image_url ?? null,
    title: input.title,
    total_calories: totals.calories,
    total_carbs_g: totals.carbs_g,
    total_protein_g: totals.protein_g,
    total_fat_g: totals.fat_g,
    nutrition_note: input.nutrition_note ?? null,
    logged_at: new Date().toISOString(),
    meal_items: input.items.map((it, idx) => ({
      id: `${id}-item-${idx}`,
      meal_id: id,
      ...it,
    })),
  };

  demoMeals = [meal, ...demoMeals];
  return meal;
}

export function demoUpdateMeal(
  mealId: string,
  updates: { title: string; log_date?: string; items: AnalyzedMealItem[] },
): void {
  const totals = updates.items.reduce(
    (acc, it) => ({
      calories: acc.calories + it.calories,
      carbs_g: Math.round((acc.carbs_g + it.carbs_g) * 10) / 10,
      protein_g: Math.round((acc.protein_g + it.protein_g) * 10) / 10,
      fat_g: Math.round((acc.fat_g + it.fat_g) * 10) / 10,
    }),
    { calories: 0, carbs_g: 0, protein_g: 0, fat_g: 0 },
  );

  demoMeals = demoMeals.map((m) =>
    m.id === mealId
      ? {
          ...m,
          title: updates.title,
          log_date: updates.log_date ?? m.log_date,
          total_calories: totals.calories,
          total_carbs_g: totals.carbs_g,
          total_protein_g: totals.protein_g,
          total_fat_g: totals.fat_g,
          meal_items: updates.items.map((it, idx) => ({
            id: `${mealId}-item-${idx}`,
            meal_id: mealId,
            ...it,
          })),
        }
      : m,
  );
}

export function demoDeleteMeal(mealId: string): void {
  demoMeals = demoMeals.filter((m) => m.id !== mealId);
}

export function demoAnalyzeMeal(req: AnalyzeMealRequest): AnalyzeMealResponse {
  if (req.input_type === 'photo') {
    return {
      title: 'Grilled chicken & rice bowl',
      items: [
        { name: 'Grilled chicken breast', estimated_grams: 150, calories: 248, carbs_g: 0, protein_g: 46.5, fat_g: 5.4 },
        { name: 'Steamed rice', estimated_grams: 180, calories: 234, carbs_g: 50.4, protein_g: 4.9, fat_g: 0.5 },
        { name: 'Mixed veggies', estimated_grams: 90, calories: 38, carbs_g: 7.5, protein_g: 2.2, fat_g: 0.3 },
      ],
      totals: { estimated_grams: 420, calories: 520, carbs_g: 57.9, protein_g: 53.6, fat_g: 6.2 },
      nutrition_note: 'Demo photo estimate: lean protein paired with steady-energy carbs.',
      confidence: 'medium',
    };
  }

  const label = req.text?.trim() || 'Home-cooked meal';
  return {
    title: label.slice(0, 42),
    items: [
      { name: label, estimated_grams: 220, calories: 380, carbs_g: 42, protein_g: 22, fat_g: 13 },
    ],
    totals: { estimated_grams: 220, calories: 380, carbs_g: 42, protein_g: 22, fat_g: 13 },
    nutrition_note: 'Demo text estimate (connect Gemini API key for live AI breakdown).',
    confidence: 'medium',
  };
}
