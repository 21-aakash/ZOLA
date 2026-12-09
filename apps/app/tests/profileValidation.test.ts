import { UserProfileSchema } from '../src/lib/profile/profileService';

describe('UserProfileSchema validation', () => {
  const validProfile = {
    full_name: 'Aakash Tembhare',
    sex: 'male' as const,
    age: 25,
    height_cm: 170,
    weight_kg: 60,
    activity_level: 'moderate' as const,
    goal: 'maintain' as const,
    target_calories: 2391,
    target_carbs_g: 299,
    target_protein_g: 149,
    target_fat_g: 66,
  };

  it('accepts a valid profile', () => {
    expect(UserProfileSchema.parse(validProfile)).toEqual(validProfile);
  });

  it('rejects out-of-range age or calories', () => {
    expect(() => UserProfileSchema.parse({ ...validProfile, age: 8 })).toThrow();
    expect(() => UserProfileSchema.parse({ ...validProfile, target_calories: 400 })).toThrow();
  });

  it('rejects blank name', () => {
    expect(() => UserProfileSchema.parse({ ...validProfile, full_name: '   ' })).toThrow();
  });
});
