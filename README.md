# ZOLA

<p align="center">
  <img src="./assets/zola-mascot.jpg" alt="ZOLA" width="220" />
</p>

Calm, AI-powered calorie and macro tracker — log meals by plain text or photo, track daily calories & macros, and browse meal history.

## Architecture
- **Web & Android App (`apps/app`):** React + Vite + TypeScript + Capacitor (talks only to the FastAPI backend via `VITE_API_URL`)
- **Backend API (`apps/api`):** FastAPI + Pydantic + `httpx` (owns Auth, Profiles/Goals, Meal CRUD, and Gemini AI meal parsing)
- **Database & Auth (`supabase/`):** Supabase Postgres + Auth + Row-Level Security
- **Landing Page (`apps/landing`):** Next.js

## Docs
- [Baseline MVP Spec](./docs/baseline-spec.md)
- [Implementation Plan](./docs/implementation-plan.md)
