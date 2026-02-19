# Galia - Project Guide

## What is Galia?
Coach digital de parejas. MVP: Pulse (check-in emocional diario), Explore (preguntas diarias), Insights (analytics).

## Tech Stack
- **Monorepo:** Turborepo + pnpm workspaces
- **Mobile:** Expo SDK 54 + Expo Router (React Native)
- **Web:** Next.js 15 (App Router) + Tailwind CSS
- **Backend:** Supabase (Postgres + Auth + RLS + Realtime)
- **Language:** TypeScript (strict)

## Project Structure
```
galia/
├── apps/mobile/       # Expo app (iOS/Android/Web)
├── apps/web/          # Next.js marketing site
├── packages/shared/   # Types, constants, validation
├── packages/supabase/ # Supabase client factory
├── packages/eslint-config/
├── packages/typescript-config/
└── supabase/migrations/  # SQL migrations (run manually in Supabase SQL Editor)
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
- Migrations numbered: 001_profiles_and_relationships, 002_add_onboarding_data, 003_pulse
- RPCs: `create_relationship`, `join_relationship` (SECURITY DEFINER)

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
