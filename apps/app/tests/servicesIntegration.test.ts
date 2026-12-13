import { setStoredToken } from '../src/lib/api/client';
import { signInWithEmail, signOut } from '../src/lib/auth/authService';
import { analyzeMeal, UnrecognizedFoodError } from '../src/lib/ai/mealAnalyzer';
import { createMeal, deleteMeal, getMealsByDate } from '../src/lib/meals/mealService';
import { getUserProfile, upsertUserProfile } from '../src/lib/profile/profileService';

describe('Frontend services -> FastAPI integration (mocked fetch)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubEnv('VITE_DEMO_MODE', 'false');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    setStoredToken(null);
  });

  it('signs in, stores bearer token, and sends it on profile requests', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: 'jwt-abc',
            user: { id: 'u1', email: 'a@b.com', full_name: 'Aakash' },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ profile: { user_id: 'u1', target_calories: 2200 } }), {
          status: 200,
        }),
      );

    const session = await signInWithEmail('a@b.com', 'password123');
    expect(session.access_token).toBe('jwt-abc');

    const profile = await getUserProfile();
    expect(profile?.target_calories).toBe(2200);

    const secondCallHeaders = fetchSpy.mock.calls[1][1]?.headers as Headers;
    expect(secondCallHeaders.get('Authorization')).toBe('Bearer jwt-abc');

    await signOut();
  });

  it('upserts profile goals via PUT /api/profile/goals', async () => {
    setStoredToken('jwt-abc');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ profile: { user_id: 'u1', target_calories: 2390 } }),
        { status: 200 },
      ),
    );

    const saved = await upsertUserProfile('u1', {
      full_name: 'Aakash',
      sex: 'male',
      age: 25,
      height_cm: 170,
      weight_kg: 60,
      activity_level: 'moderate',
      goal: 'maintain',
      target_calories: 2390,
      target_carbs_g: 299,
      target_protein_g: 149,
      target_fat_g: 66,
    });
    expect(saved.target_calories).toBe(2390);
  });

  it('handles analyzeMeal 200 and 422 UnrecognizedFoodError', async () => {
    setStoredToken('jwt-abc');
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            title: 'Oats',
            items: [
              {
                name: 'Oatmeal',
                estimated_grams: 200,
                calories: 150,
                carbs_g: 27,
                protein_g: 5,
                fat_g: 3,
              },
            ],
            totals: { estimated_grams: 200, calories: 150, carbs_g: 27, protein_g: 5, fat_g: 3 },
            confidence: 'high',
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: 'UNRECOGNIZED_FOOD', message: 'No food found.' }),
          { status: 422 },
        ),
      );

    const ok = await analyzeMeal({ input_type: 'text', text: 'oats' });
    expect(ok.totals.calories).toBe(150);

    await expect(analyzeMeal({ input_type: 'photo', image_base64: 'xyz' })).rejects.toThrow(
      UnrecognizedFoodError,
    );
  });

  it('creates, lists, and deletes meals via FastAPI endpoints', async () => {
    setStoredToken('jwt-abc');
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ meal: { id: 'm1', title: 'Oats', total_calories: 150 } }), {
          status: 201,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ meals: [{ id: 'm1', title: 'Oats', total_calories: 150 }] }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const created = await createMeal('u1', {
      log_date: '2026-12-13',
      input_type: 'text',
      title: 'Oats',
      items: [
        { name: 'Oatmeal', estimated_grams: 200, calories: 150, carbs_g: 27, protein_g: 5, fat_g: 3 },
      ],
    });
    expect(created.id).toBe('m1');

    const list = await getMealsByDate('u1', '2026-12-13');
    expect(list).toHaveLength(1);

    await expect(deleteMeal('m1')).resolves.toBeUndefined();
  });
});
