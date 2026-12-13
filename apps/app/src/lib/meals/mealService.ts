import type { AnalyzedMealItem } from '../ai/mealAnalyzer';
import { apiFetch } from '../api/client';
import {
  demoCreateMeal,
  demoDeleteMeal,
  demoGetLoggedDatesForMonth,
  demoGetMealsByDate,
  demoUpdateMeal,
  isDemoMode,
} from '../demo/demoStore';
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
  image_base64?: string | null;
  mime_type?: string;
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
  _userId: string,
  logDate: string,
): Promise<MealWithItems[]> {
  if (isDemoMode()) return demoGetMealsByDate(logDate);
  const res = await apiFetch<{ meals: MealWithItems[] }>(
    `/api/meals?date=${encodeURIComponent(logDate)}`,
  );
  return res.meals ?? [];
}

export async function getLoggedDatesForMonth(
  _userId: string,
  yearMonth: string,
): Promise<string[]> {
  if (isDemoMode()) return demoGetLoggedDatesForMonth(yearMonth);
  const res = await apiFetch<{ dates: string[] }>(
    `/api/meals/history-dates?month=${encodeURIComponent(yearMonth)}`,
  );
  return res.dates ?? [];
}

export async function createMeal(
  _userId: string,
  input: CreateMealInput,
): Promise<MealWithItems> {
  if (isDemoMode()) return demoCreateMeal(input);
  const res = await apiFetch<{ meal: MealWithItems }>('/api/meals', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.meal;
}

export async function updateMeal(
  mealId: string,
  updates: { title: string; log_date?: string; items: AnalyzedMealItem[] },
): Promise<void> {
  if (isDemoMode()) {
    demoUpdateMeal(mealId, updates);
    return;
  }
  await apiFetch(`/api/meals/${encodeURIComponent(mealId)}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function deleteMeal(mealId: string): Promise<void> {
  if (isDemoMode()) {
    demoDeleteMeal(mealId);
    return;
  }
  await apiFetch(`/api/meals/${encodeURIComponent(mealId)}`, {
    method: 'DELETE',
  });
}
