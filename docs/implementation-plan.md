# ZenCalorie Clone — Baseline MVP Implementation Plan

> **Reference:** [baseline-spec.md](./baseline-spec.md)
> **Confirmed Stack:** React + Vite + TypeScript + Capacitor (Web & Android app), Next.js (Landing page), Supabase (Postgres, Auth, Storage, Edge Functions), Google Gemini Free Tier (`gemini-2.5-flash` for multimodal text + photo analysis).
> **Rule:** Strictly implement the baseline MVP loop (Goal setup, AI text/photo meal logging, Daily Dashboard, Meal History). No Phase 2 features.

---

## Milestone 1: Project Scaffolding & Folder Structure
**Goal:** Initialize a clean, typed monorepo/workspace with linting, testing, and environment configuration.

- **Structure (`zencalorie-clone/`):**
  - `apps/app/` — React + Vite + TypeScript + Capacitor (core app: `auth`, `onboarding`, `dashboard`, `log`, `history`, `settings/goals`)
    - `src/lib/nutrition/` — Pure functions for Mifflin-St Jeor BMR/TDEE & macro split calculations
    - `src/lib/supabase/` — Supabase client & typed DB/Edge Function helpers
    - `src/components/` — Reusable UI primitives (macro progress bars, meal cards, calendar)
    - `tests/` — Vitest unit & component tests
  - `apps/landing/` — Next.js marketing/landing page (scaffolded minimally, links to app)
  - `supabase/` — SQL migrations, RLS policies, and `analyze-meal` Edge Function
- **Env:** `.env.example` documenting `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `GEMINI_API_KEY` (stored as Supabase Edge Function secret).
- **Verification & Checks:**
  - `tsc --noEmit`, linter, and `vitest` execute cleanly on a smoke test.
  - Vite dev server and Next.js landing page boot locally without errors.

---

## Milestone 2: Database Schema & Auth (Supabase)
**Goal:** Persist `users` (via Supabase Auth `auth.users`), `user_profiles`, `meals`, and `meal_items` with Row-Level Security (RLS).

- **Schema (`supabase/migrations/`):** Implement `user_profiles`, `meals`, and `meal_items` per `baseline-spec.md` §2 with `user_id` referencing `auth.users(id)`, cascade deletes, and composite index on `meals(user_id, log_date)`.
- **RLS Policies:** Strict per-user policies (`auth.uid() = user_id`) on all tables and meal-photo Storage bucket.
- **Auth & Goal Setup:**
  - Supabase email + password signup/login and session persistence.
  - Profile/Goals service saving biometrics and computing Mifflin-St Jeor TDEE + macro targets (with manual override support).
- **Verification & Checks:**
  - Migration applies cleanly to Supabase (local or linked project).
  - Unit tests for Mifflin-St Jeor & macro math (male/female, activity levels, lose/maintain/gain).
  - Integration/unit tests for auth guard and RLS/profile validation.

---

## Milestone 3: AI Meal-Parser API (Supabase Edge Function + Gemini)
**Goal:** Implement `analyze-meal` Edge Function (`POST /functions/v1/analyze-meal`) and Meal CRUD service matching `baseline-spec.md` §3.

- **AI Parser (`supabase/functions/analyze-meal/`):**
  - Verifies Supabase JWT; accepts `{ input_type, text?, image_base64? }`.
  - Calls Google Gemini (`gemini-2.5-flash` free tier) with structured JSON output enforcing `title`, `items[]`, `totals`, `nutrition_note`, `confidence`.
  - Validates response with Zod; recomputes `totals` from `items` so numbers always add up.
  - Returns `422 UNRECOGNIZED_FOOD` when input cannot be parsed as food.
- **Meal CRUD (`apps/app/src/lib/meals/`):**
  - Fetch meals by `log_date` (and logged dates by month for history calendar).
  - Insert meal + `meal_items` (plus optional photo upload to Supabase Storage).
  - Update meal/items (manual edits or re-analyze) and delete meal.
- **Verification & Checks:**
  - Unit tests with mocked Gemini responses covering valid text, valid photo, malformed JSON handling, and `422` unrecognized input.
  - Unit/integration tests for meal totals aggregation, edit, and delete logic.

---

## Milestone 4: Core UI Screens & End-to-End Verification
**Goal:** Build the calm, minimal UI in `apps/app` (plus Capacitor Android config) for the full MVP loop.

- **Screens:**
  1. **Auth & Onboarding (`/auth/login`, `/auth/signup`, `/onboarding`, `/settings/goals`):** Biometrics form -> calculated TDEE & macro targets with manual override.
  2. **Daily Dashboard (`/dashboard`):** Date selector (`Today` + prev/next), `consumed / target kcal` header, Carbs/Protein/Fat progress bars, and Today's Meals list (expandable items, edit, delete).
  3. **Log Meal (`/log` or Modal):** Text input + Photo upload/Capacitor Camera capture -> loading state -> editable review card -> Save to selected date.
  4. **Meal History (`/history`):** Monthly calendar highlighting logged days; clicking a date loads that day's summary and meals.
- **Verification & Checks:**
  - Production build (`npm run build` for Vite app + Next.js landing) and `npx cap sync android` succeed with zero errors.
  - Full typecheck + all Vitest unit/integration tests pass.
  - Smoke check of the complete loop: Signup -> Onboarding -> Log text meal -> Log photo meal -> Edit/Delete meal -> View History calendar.
