import type { ActivityLevel, GoalType, Sex } from '../nutrition/goals';

export interface UserProfileRow {
  user_id: string;
  full_name: string;
  sex: Sex;
  age: number;
  height_cm: number;
  weight_kg: number;
  activity_level: ActivityLevel;
  goal: GoalType;
  target_calories: number;
  target_carbs_g: number;
  target_protein_g: number;
  target_fat_g: number;
  updated_at: string;
}

export type InputType = 'text' | 'photo' | 'manual';

export interface MealRow {
  id: string;
  user_id: string;
  log_date: string;
  input_type: InputType;
  raw_text: string | null;
  image_url: string | null;
  title: string;
  total_calories: number;
  total_carbs_g: number;
  total_protein_g: number;
  total_fat_g: number;
  nutrition_note: string | null;
  logged_at: string;
}

export interface MealItemRow {
  id: string;
  meal_id: string;
  name: string;
  estimated_grams: number;
  calories: number;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
}

export interface MealWithItems extends MealRow {
  meal_items: MealItemRow[];
}
