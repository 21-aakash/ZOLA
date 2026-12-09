import {
  calculateBMR,
  calculateDailyTargets,
  cmToFeetInches,
  feetInchesToCm,
  kgToLbs,
  lbsToKg,
} from '../src/lib/nutrition/goals';

describe('Mifflin-St Jeor & macro target calculations', () => {
  it('computes male BMR accurately', () => {
    // 10*70 + 6.25*175 - 5*28 + 5 = 700 + 1093.75 - 140 + 5 = 1658.75 -> 1659
    expect(calculateBMR('male', 28, 175, 70)).toBe(1659);
  });

  it('computes female BMR accurately', () => {
    // 10*60 + 6.25*165 - 5*25 - 161 = 600 + 1031.25 - 125 - 161 = 1345.25 -> 1345
    expect(calculateBMR('female', 25, 165, 60)).toBe(1345);
  });

  it('applies activity multiplier and goal offset for maintain, lose, and gain', () => {
    const base = {
      sex: 'male' as const,
      age: 25,
      height_cm: 170,
      weight_kg: 60,
      activity_level: 'moderate' as const,
    };

    const maintain = calculateDailyTargets({ ...base, goal: 'maintain' });
    expect(maintain.tdee).toBe(maintain.target_calories);
    // 10*60 + 6.25*170 - 5*25 + 5 = 1542.5 -> 1543 * 1.55 = 2391.65 -> 2392
    expect(maintain.target_calories).toBe(2392);

    const lose = calculateDailyTargets({ ...base, goal: 'lose' });
    expect(lose.target_calories).toBe(maintain.tdee - 500);

    const gain = calculateDailyTargets({ ...base, goal: 'gain' });
    expect(gain.target_calories).toBe(maintain.tdee + 300);
  });

  it('clamps daily calories to at least 1200 kcal', () => {
    const small = calculateDailyTargets({
      sex: 'female',
      age: 50,
      height_cm: 150,
      weight_kg: 45,
      activity_level: 'sedentary',
      goal: 'lose',
    });
    expect(small.target_calories).toBe(1200);
  });

  it('converts imperial/metric height and weight cleanly', () => {
    expect(lbsToKg(154)).toBeCloseTo(69.9, 1);
    expect(kgToLbs(70)).toBeCloseTo(154.3, 1);
    expect(feetInchesToCm(5, 10)).toBeCloseTo(177.8, 1);
    expect(cmToFeetInches(178)).toEqual({ feet: 5, inches: 10 });
  });
});
