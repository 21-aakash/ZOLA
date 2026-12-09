import { z } from 'zod';
import { getSupabaseClient } from '../supabase/client';
import type { UserProfileRow } from '../supabase/types';

export const UserProfileSchema = z.object({
  full_name: z.string().trim().min(1, 'Name is required').max(100),
  sex: z.enum(['male', 'female']),
  age: z.number().int().min(13).max(120),
  height_cm: z.number().min(50).max(300),
  weight_kg: z.number().min(20).max(500),
  activity_level: z.enum(['sedentary', 'light', 'moderate', 'active', 'very_active']),
  goal: z.enum(['lose', 'maintain', 'gain']),
  target_calories: z.number().int().min(800).max(10000),
  target_carbs_g: z.number().int().min(0),
  target_protein_g: z.number().int().min(0),
  target_fat_g: z.number().int().min(0),
});

export type UserProfileInput = z.infer<typeof UserProfileSchema>;

export async function getUserProfile(userId: string): Promise<UserProfileRow | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data as UserProfileRow | null;
}

export async function upsertUserProfile(
  userId: string,
  input: UserProfileInput,
): Promise<UserProfileRow> {
  const parsed = UserProfileSchema.parse(input);
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('user_profiles')
    .upsert(
      {
        user_id: userId,
        ...parsed,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    )
    .select('*')
    .single();

  if (error) throw error;
  return data as UserProfileRow;
}
