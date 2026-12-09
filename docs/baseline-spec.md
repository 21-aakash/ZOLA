# ZenCalorie Clone — Baseline MVP Specification

> **Scope:** Core baseline MVP loop only (onboarding & goal calculation, AI text + photo meal logging, daily calorie & macro dashboard, and meal history). Derived from inspecting `https://zencalorie.com/`.

---

## 1. Core User Flows & Screens (MVP Only)

### 1.1 Auth & Onboarding (`/auth/signup`, `/auth/login`, `/onboarding`)
- **Sign Up / Log In:** Email + password authentication (with name on signup).
- **Goal Setup (Onboarding):**
  1. Collects `sex`, `age`, `height_cm`, `weight_kg`, `activity_level` (`sedentary`, `light`, `moderate`, `active`, `very_active`), and `goal` (`lose`, `maintain`, `gain`).
  2. Calculates BMR & TDEE using the **Mifflin-St Jeor** equation, applies goal adjustment (e.g., `-500 kcal/day` for `lose`, `0` for `maintain`, `+300–500 kcal/day` for `gain`), and derives daily macro targets (`carbs_g`, `protein_g`, `fat_g` using 4/4/9 kcal/g).
  3. Allows manual override of daily calorie and macro targets on the Goals screen (`/settings/goals`).

### 1.2 Daily Calorie & Macro Dashboard (`/dashboard`)
- **Date Header:** Defaults to `Today` with quick prev/next day navigation and a `consumed / target kcal` readout (e.g., `1,130 / 2,100 kcal`).
- **Macro Progress:** Visual progress bars for **Carbs (g)**, **Protein (g)**, and **Fat (g)** against daily targets. Calm UI—no red warnings or punitive scores.
- **Today's Meals List:** Chronological cards for each logged meal showing:
  - Meal summary / input text (or photo thumbnail)
  - Itemized breakdown (food name, estimated grams, kcal, C/P/F)
  - Optional brief neutral nutrition note
  - Edit (manual macro/gram adjustment or re-analyze text) and Delete actions.

### 1.3 AI Meal Logging (`/log` or Dashboard Modal/Drawer)
- **Text Mode:** Single natural-language input (e.g., `"Grilled chicken with rice and a side salad"` or `"4 bread slice, 2 egg"`). Supports regional and home-cooked dishes without database search.
- **Photo Mode:** Camera capture or image upload; AI identifies plate components, estimates portion sizes in grams, and returns calories + macros.
- **Review & Save:** Displays parsed items + totals so the user can tweak quantities/macros or reword before saving to the selected date.

### 1.4 Meal History (`/history`)
- **Calendar View:** Monthly calendar highlighting days with logged meals.
- **Day Drill-Down:** Clicking any date opens that day's calorie/macro summary and meal list (same read/edit view as Dashboard).

---

## 2. Data Model

### `users`
| Field | Type | Notes |
|---|---|---|
| `id` | `uuid` (PK) | |
| `name` | `string` | |
| `email` | `string` (unique) | |
| `password_hash` | `string` | |
| `created_at` | `timestamp` | |

### `user_profiles` (Biometrics & Daily Targets)
| Field | Type | Notes |
|---|---|---|
| `user_id` | `uuid` (PK, FK -> `users.id`) | |
| `sex` | `enum('male','female')` | |
| `age` | `int` | Years |
| `height_cm` | `float` | |
| `weight_kg` | `float` | |
| `activity_level` | `enum('sedentary','light','moderate','active','very_active')` | |
| `goal` | `enum('lose','maintain','gain')` | |
| `target_calories` | `int` | Computed via Mifflin-St Jeor or overridden |
| `target_carbs_g` | `int` | |
| `target_protein_g` | `int` | |
| `target_fat_g` | `int` | |
| `updated_at` | `timestamp` | |

### `meals` (Daily Meal Log Entries)
| Field | Type | Notes |
|---|---|---|
| `id` | `uuid` (PK) | |
| `user_id` | `uuid` (FK -> `users.id`) | Indexed with `log_date` |
| `log_date` | `date` | `YYYY-MM-DD` in user's local date |
| `input_type` | `enum('text','photo','manual')` | |
| `raw_text` | `text` (nullable) | Original user prompt |
| `image_url` | `string` (nullable) | Stored meal photo if `photo` |
| `title` | `string` | Short meal label (e.g., `"Bread and eggs"`) |
| `total_calories` | `int` | Sum of `meal_items` |
| `total_carbs_g` | `float` | |
| `total_protein_g` | `float` | |
| `total_fat_g` | `float` | |
| `nutrition_note` | `string` (nullable) | Brief neutral AI summary |
| `logged_at` | `timestamp` | |

### `meal_items` (Itemized Breakdown per Meal)
| Field | Type | Notes |
|---|---|---|
| `id` | `uuid` (PK) | |
| `meal_id` | `uuid` (FK -> `meals.id`, cascade) | |
| `name` | `string` | e.g., `"Paneer"`, `"Steamed broccoli"` |
| `estimated_grams` | `float` | Portion weight in grams |
| `calories` | `int` | |
| `carbs_g` | `float` | |
| `protein_g` | `float` | |
| `fat_g` | `float` | |

> **Daily Log Aggregation:** Daily totals (`consumed_calories`, `consumed_carbs_g`, `consumed_protein_g`, `consumed_fat_g`) are derived by summing `meals` for `(user_id, log_date)`—no redundant daily summary table required for MVP.

---

## 3. AI Food-Analysis Input / Output JSON Contract

### Request (`POST /api/meals/analyze`)
Supports either natural-language `text`, a base64/URL `image`, or both (image + clarifying caption).

```json
{
  "input_type": "text | photo",
  "text": "4 bread slice, 2 egg",
  "image_base64": "<optional base64-encoded JPEG/PNG/WebP>"
}
```

### Response (`200 OK`)
```json
{
  "title": "Bread and eggs",
  "items": [
    {
      "name": "Bread slices (4)",
      "estimated_grams": 120,
      "calories": 320,
      "carbs_g": 60.0,
      "protein_g": 10.0,
      "fat_g": 4.0
    },
    {
      "name": "Whole eggs (2)",
      "estimated_grams": 100,
      "calories": 155,
      "carbs_g": 1.1,
      "protein_g": 12.6,
      "fat_g": 10.6
    }
  ],
  "totals": {
    "estimated_grams": 220,
    "calories": 475,
    "carbs_g": 61.1,
    "protein_g": 22.6,
    "fat_g": 14.6
  },
  "nutrition_note": "Balanced source of quick energy from bread and complete protein from eggs.",
  "confidence": "medium"
}
```

### Error / Unparseable Input (`422 Unprocessable Entity`)
```json
{
  "error": "UNRECOGNIZED_FOOD",
  "message": "Could not identify food items from the provided input. Please describe the meal or try a clearer photo."
}
```

---

## 4. Phase 2 Backlog (Deferred)

Features observed on ZenCalorie that are **explicitly excluded** from the baseline MVP:
- **Exercise / Workout Logging:** Parsing workouts from text (e.g., `"30 min cycling"`) and tracking calories burned.
- **Micronutrients, Vitamins & Minerals:** Tracking Vitamins A/C/D/E/K/B-complex, minerals (calcium, iron, potassium, magnesium), fiber, sugar, cholesterol, omega-3, caffeine, and alcohol.
- **Water, Weight & Sleep Trackers:** Daily hydration, body-weight trend charts, and sleep hours/quality.
- **Cycle Tracking:** Optional period/cycle length estimation.
- **Weekly Summary & Reminders:** Weekly aggregate reports and email reminders.
- **Saved Favorite Meals:** One-tap re-logging of frequent meals.
- **Billing & Paywall:** 5-entry free trial limit and Pro monthly/yearly subscriptions.
