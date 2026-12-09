-- ZenCalorie Clone: Baseline MVP Schema & Row-Level Security

-- 1. User Profiles (Biometrics & Daily Targets)
CREATE TABLE IF NOT EXISTS public.user_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  sex TEXT NOT NULL CHECK (sex IN ('male', 'female')),
  age INTEGER NOT NULL CHECK (age >= 13 AND age <= 120),
  height_cm REAL NOT NULL CHECK (height_cm > 50 AND height_cm < 300),
  weight_kg REAL NOT NULL CHECK (weight_kg > 20 AND weight_kg < 500),
  activity_level TEXT NOT NULL CHECK (
    activity_level IN ('sedentary', 'light', 'moderate', 'active', 'very_active')
  ),
  goal TEXT NOT NULL CHECK (goal IN ('lose', 'maintain', 'gain')),
  target_calories INTEGER NOT NULL CHECK (target_calories >= 800 AND target_calories <= 10000),
  target_carbs_g INTEGER NOT NULL CHECK (target_carbs_g >= 0),
  target_protein_g INTEGER NOT NULL CHECK (target_protein_g >= 0),
  target_fat_g INTEGER NOT NULL CHECK (target_fat_g >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Meals (Daily Meal Log Entries)
CREATE TABLE IF NOT EXISTS public.meals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  input_type TEXT NOT NULL CHECK (input_type IN ('text', 'photo', 'manual')),
  raw_text TEXT,
  image_url TEXT,
  title TEXT NOT NULL,
  total_calories INTEGER NOT NULL CHECK (total_calories >= 0),
  total_carbs_g REAL NOT NULL CHECK (total_carbs_g >= 0),
  total_protein_g REAL NOT NULL CHECK (total_protein_g >= 0),
  total_fat_g REAL NOT NULL CHECK (total_fat_g >= 0),
  nutrition_note TEXT,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meals_user_date ON public.meals (user_id, log_date DESC, logged_at DESC);

-- 3. Meal Items (Itemized Breakdown per Meal)
CREATE TABLE IF NOT EXISTS public.meal_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_id UUID NOT NULL REFERENCES public.meals(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  estimated_grams REAL NOT NULL CHECK (estimated_grams >= 0),
  calories INTEGER NOT NULL CHECK (calories >= 0),
  carbs_g REAL NOT NULL CHECK (carbs_g >= 0),
  protein_g REAL NOT NULL CHECK (protein_g >= 0),
  fat_g REAL NOT NULL CHECK (fat_g >= 0)
);

CREATE INDEX IF NOT EXISTS idx_meal_items_meal_id ON public.meal_items (meal_id);

-- 4. Enable Row-Level Security
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_items ENABLE ROW LEVEL SECURITY;

-- Policies for user_profiles
CREATE POLICY "Users can view own profile"
  ON public.user_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile"
  ON public.user_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
  ON public.user_profiles FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policies for meals
CREATE POLICY "Users can view own meals"
  ON public.meals FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own meals"
  ON public.meals FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own meals"
  ON public.meals FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own meals"
  ON public.meals FOR DELETE
  USING (auth.uid() = user_id);

-- Policies for meal_items (scoped via parent meal ownership)
CREATE POLICY "Users can view own meal items"
  ON public.meal_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.meals
      WHERE meals.id = meal_items.meal_id AND meals.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own meal items"
  ON public.meal_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.meals
      WHERE meals.id = meal_items.meal_id AND meals.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own meal items"
  ON public.meal_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.meals
      WHERE meals.id = meal_items.meal_id AND meals.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own meal items"
  ON public.meal_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.meals
      WHERE meals.id = meal_items.meal_id AND meals.user_id = auth.uid()
    )
  );

-- 5. Private Storage Bucket for Meal Photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('meal-photos', 'meal-photos', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can upload own meal photos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'meal-photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view own meal photos"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'meal-photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own meal photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'meal-photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
