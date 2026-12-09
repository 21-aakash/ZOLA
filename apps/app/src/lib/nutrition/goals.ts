export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type GoalType = 'lose' | 'maintain' | 'gain';

export interface BiometricsInput {
  sex: Sex;
  age: number;
  height_cm: number;
  weight_kg: number;
  activity_level: ActivityLevel;
  goal: GoalType;
}

export interface DailyTargets {
  bmr: number;
  tdee: number;
  target_calories: number;
  target_carbs_g: number;
  target_protein_g: number;
  target_fat_g: number;
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const GOAL_CALORIE_OFFSET: Record<GoalType, number> = {
  lose: -500,
  maintain: 0,
  gain: 300,
};

/**
 * Calculates BMR using the Mifflin-St Jeor equation:
 * - Male:   10 * weight(kg) + 6.25 * height(cm) - 5 * age(y) + 5
 * - Female: 10 * weight(kg) + 6.25 * height(cm) - 5 * age(y) - 161
 */
export function calculateBMR(
  sex: Sex,
  age: number,
  height_cm: number,
  weight_kg: number,
): number {
  const base = 10 * weight_kg + 6.25 * height_cm - 5 * age;
  return Math.round(sex === 'male' ? base + 5 : base - 161);
}

/**
 * Derives daily calorie and macro targets (50% carbs / 25% protein / 25% fat)
 * from biometrics, clamped to a safe minimum of 1200 kcal.
 */
export function calculateDailyTargets(input: BiometricsInput): DailyTargets {
  const bmr = calculateBMR(input.sex, input.age, input.height_cm, input.weight_kg);
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[input.activity_level]);
  const target_calories = Math.max(1200, tdee + GOAL_CALORIE_OFFSET[input.goal]);

  const target_carbs_g = Math.round((target_calories * 0.5) / 4);
  const target_protein_g = Math.round((target_calories * 0.25) / 4);
  const target_fat_g = Math.round((target_calories * 0.25) / 9);

  return {
    bmr,
    tdee,
    target_calories,
    target_carbs_g,
    target_protein_g,
    target_fat_g,
  };
}

export function lbsToKg(lbs: number): number {
  return Math.round(lbs * 0.45359237 * 10) / 10;
}

export function kgToLbs(kg: number): number {
  return Math.round((kg / 0.45359237) * 10) / 10;
}

export function feetInchesToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * 2.54 * 10) / 10;
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm / 2.54);
  return {
    feet: Math.floor(totalInches / 12),
    inches: totalInches % 12,
  };
}
