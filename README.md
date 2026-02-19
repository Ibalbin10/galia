# Galia

Coach digital de parejas. Un espacio independiente donde escucharse, entenderse y trabajar la relación.

## MVP

| Tab | Descripción |
|-----|-------------|
| **Pulse** | Check-in emocional diario: rating 1-5, emociones, influencias +/-, texto libre |
| **Explore** | Pregunta del día con reveal mutuo |
| **Insights** | Estadísticas semanales, top emociones, top influencias |

## Tech Stack

- **Mobile:** Expo (React Native) + Expo Router
- **Web:** Next.js 15 + Tailwind CSS
- **Backend:** Supabase (Postgres, Auth, RLS, Realtime)
- **Monorepo:** Turborepo + pnpm

## Setup

```bash
# 1. Instalar dependencias
pnpm install

# 2. Configurar variables de entorno
cp .env.example apps/mobile/.env
cp .env.example apps/web/.env.local
# Editar ambos archivos con tus credenciales de Supabase
# Mobile usa EXPO_PUBLIC_ prefix, Web usa NEXT_PUBLIC_ prefix

# 3. Ejecutar migraciones
# Copiar contenido de supabase/migrations/*.sql al SQL Editor de Supabase (en orden)

# 4. Arrancar
pnpm dev
```

## Estructura

```
galia/
├── apps/
│   ├── mobile/          # Expo app
│   └── web/             # Next.js marketing site
├── packages/
│   ├── shared/          # Tipos compartidos
│   ├── supabase/        # Cliente Supabase
│   ├── eslint-config/
│   └── typescript-config/
└── supabase/
    └── migrations/      # SQL migrations
```

## Estado

- [x] Fase 1: Auth y Perfiles
- [x] Fase 2: Onboarding y Pairing
- [x] Fase 3: Pulse (check-in emocional)
- [ ] Fase 4: Explore (preguntas diarias)
- [ ] Fase 5: Insights (analytics)
- [ ] Fase 6: Web Marketing
- [ ] Fase 7: Polish y test con parejas
