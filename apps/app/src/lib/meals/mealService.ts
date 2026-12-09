import { recomputeMealTotals, type AnalyzedMealItem } from '../ai/mealAnalyzer';
import { getSupabaseClient } from '../supabase/client';
import type { InputType, MealWithItems } from '../supabase/types';

export interface DailyMacroTotals {
  calories: number;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
}

export interface CreateMealInput {
  log_date: string;
  input_type: InputType;
  raw_text?: string | null;
  image_url?: string | null;
  title: string;
  nutrition_note?: string | null;
  items: AnalyzedMealItem[];
}

export function computeDailyTotals(meals: MealWithItems[]): DailyMacroTotals {
  return meals.reduce<DailyMacroTotals>(
    (acc, meal) => ({
      calories: acc.calories + meal.total_calories,
      carbs_g: Math.round((acc.carbs_g + meal.total_carbs_g) * 10) / 10,
      protein_g: Math.round((acc.protein_g + meal.total_protein_g) * 10) / 10,
      fat_g: Math.round((acc.fat_g + meal.total_fat_g) * 10) / 10,
    }),
    { calories: 0, carbs_g: 0, protein_g: 0, fat_g: 0 },
  );
}

export async function getMealsByDate(
  userId: string,
  logDate: string,
): Promise<MealWithItems[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('meals')
    .select('*, meal_items(*)')
    .eq('user_id', userId)
    .eq('log_date', logDate)
    .order('logged_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as MealWithItems[];
}

export async function getLoggedDatesForMonth(
  userId: string,
  yearMonth: string, // YYYY-MM
): Promise<string[]> {
  const startDate = `${yearMonth}-01`;
  const [year, month] = yearMonth.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${yearMonth}-${String(lastDay).padStart(2, '0')}`;

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('meals')
    .select('log_date')
    .eq('user_id', userId)
    .gte('log_date', startDate)
    .lte('log_date', endDate);

  if (error) throw error;
  const unique = new Set((data ?? []).map((row: { log_date: string }) => row.log_date));
  return Array.from(unique);
}

export async function createMeal(
  userId: string,
  input: CreateMealInput,
): Promise<MealWithItems> {
  const totals = recomputeMealTotals(input.items);
  const supabase = getSupabaseClient();

  const { data: meal, error: mealErr } = await supabase
    .from('meals')
    .insert({
      user_id: userId,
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
    })
    .select('*')
    .single();

  if (mealErr) throw mealErr;

  const itemRows = input.items.map((item) => ({
    meal_id: meal.id,
    name: item.name,
    estimated_grams: item.estimated_grams,
    calories: Math.round(item.calories),
    carbs_g: item.carbs_g,
    protein_g: item.protein_g,
    fat_g: item.fat_g,
  }));

  const { data: items, error: itemsErr } = await supabase
    .from('meal_items')
    .insert(itemRows)
    .select('*');

  if (itemsErr) throw itemsErr;

  return { ...(meal as MealWithItems), meal_items: items ?? [] };
}

export async function updateMeal(
  mealId: string,
  updates: { title: string; log_date?: string; items: AnalyzedMealItem[] },
): Promise<void> {
  const totals = recomputeMealTotals(updates.items);
  const supabase = getSupabaseClient();

  const patch: Record<string, unknown> = {
    title: updates.title,
    total_calories: totals.calories,
    total_carbs_g: totals.carbs_g,
    total_protein_g: totals.protein_g,
    total_fat_g: totals.fat_g,
  };
  if (updates.log_date) patch.log_date = updates.log_date;

  const { error: mealErr } = await supabase.from('meals').update(patch).eq('id', mealId);
  if (mealErr) throw mealErr;

  const { error: delErr } = await supabase.from('meal_items').delete().eq('meal_id', mealId);
  if (delErr) throw delErr;

  if (updates.items.length > 0) {
    const { error: insErr } = await supabase.from('meal_items').insert(
      updates.items.map((item) => ({
        meal_id: mealId,
        name: item.name,
        estimated_grams: item.estimated_grams,
        calories: Math.round(item.calories),
        carbs_g: item.carbs_g,
        protein_g: item.protein_g,
        fat_g: item.fat_g,
      })),
    );
    if (insErr) throw insErr;
  }
}

export async function deleteMeal(mealId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('meals').delete().eq('id', mealId);
  if (error) throw error;
}
