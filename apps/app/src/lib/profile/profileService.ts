import { z } from 'zod';
import { apiFetch } from '../api/client';
import { demoGetProfile, demoUpsertProfile, isDemoMode } from '../demo/demoStore';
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

export async function getUserProfile(_userId?: string): Promise<UserProfileRow | null> {
  if (isDemoMode()) return demoGetProfile();
  const res = await apiFetch<{ profile: UserProfileRow | null }>('/api/profile/goals');
  return res.profile;
}

export async function upsertUserProfile(
  _userId: string,
  input: UserProfileInput,
): Promise<UserProfileRow> {
  const parsed = UserProfileSchema.parse(input);
  if (isDemoMode()) return demoUpsertProfile(parsed);
  const res = await apiFetch<{ profile: UserProfileRow }>('/api/profile/goals', {
    method: 'PUT',
    body: JSON.stringify(parsed),
  });
  return res.profile;
}
