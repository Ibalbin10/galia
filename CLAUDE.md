# Galia - Project Guide

## What is Galia?
Coach digital de parejas. Funcionalidades: Pulse (check-in emocional diario), Explore (preguntas, quizzes, juegos), Insights (analytics semanal), Home (ruta diaria).

## Tech Stack
- **Monorepo:** Turborepo + pnpm workspaces
- **Mobile:** Expo SDK 54 + Expo Router (React Native)
- **Web:** Next.js 15 (App Router) + Tailwind CSS v4
- **Backend:** Supabase (Postgres + Auth + RLS + Realtime)
- **Language:** TypeScript (strict)

## Project Structure
```
galia/
├── apps/mobile/       # Expo app (iOS/Android)
├── apps/web/          # Next.js (landing + app funcional)
│   └── src/app/app/   # Rutas protegidas: home, pulse, explore, question, insights, pair, game/[id], quiz/[id]
├── packages/shared/   # Types, constants
├── packages/supabase/ # Supabase client factory
├── packages/typescript-config/
└── supabase/migrations/  # SQL migrations 001-008
```

## Key Patterns

### Navigation (Expo Router)
- `(auth)/` — welcome, login, signup
- `(onboarding)/` — commitment, motivation, reminder, profile-setup, create-pair, join-pair
- `(tabs)/` — pulse (index), explore, insights

### Auth Guard (_layout.tsx)
Root layout checks: no session → (auth), session + !onboarding_completed → (onboarding), session + onboarding → (tabs).

### Database
- RLS on all tables. `user_relationship_id()` helper scopes couple data.
- Migrations: 001_profiles, 002_onboarding, 003_pulse, 004_explore, 005_quizzes_and_games, 006_waitlist, 007_fixes, 008_daily_rotation
- RPCs: `create_relationship`, `join_relationship`, `get_daily_question`, `get_daily_quiz`, `get_daily_game` (SECURITY DEFINER)

### Supabase Client
- Mobile: `apps/mobile/lib/supabase.ts` with expo-secure-store adapter
- Web: `apps/web/src/lib/supabase.ts` with @supabase/ssr

### Design
- Primary color: `#E8927C` (coral/salmon)
- Background: `#FFF5F3` (warm off-white)
- Styles: React Native StyleSheet (no NativeWind yet)

## Commands
```bash
pnpm dev              # Start all apps (turbo)
pnpm --filter @galia/mobile dev   # Start mobile only
pnpm --filter @galia/web dev      # Start web only
pnpm build            # Build all
pnpm typecheck        # TypeScript check all
```

## Environment Variables
Copy `.env.example` and fill in Supabase credentials:
- Mobile: `apps/mobile/.env` (EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY)
- Web: `apps/web/.env.local` (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)

## Rules
- No `as any`, `@ts-ignore`, `@ts-expect-error`
- Fix minimally — no refactoring while fixing bugs
- Self-documenting code — no obvious comments
- No commented-out code
- Run typecheck after changes
