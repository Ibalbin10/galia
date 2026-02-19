# Galia

Coach digital de parejas. Un espacio independiente donde escucharse, entenderse y trabajar la relación.

## MVP

| Tab | Descripción |
|-----|-------------|
| **Pulse** | Check-in emocional diario: rating 1-5, emociones, influencias +/-, texto libre |
| **Explore** | Pregunta del día con reveal mutuo, quizzes de compatibilidad, juegos (You or Me, This or That) |
| **Insights** | Estadísticas semanales, top emociones, top influencias, vista individual/pareja/juntos |
| **Home** | Ruta diaria con progreso (pulse → quiz → pregunta → juego) |

## Tech Stack

- **Mobile:** Expo SDK 54 (React Native) + Expo Router
- **Web:** Next.js 15 (App Router) + Tailwind CSS v4
- **Backend:** Supabase (Postgres, Auth, RLS, RPCs)
- **Monorepo:** Turborepo + pnpm
- **Deploy:** Vercel (galia-web.vercel.app)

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
│   ├── mobile/          # Expo app (iOS/Android)
│   └── web/             # Next.js (landing + app)
├── packages/
│   ├── shared/          # Tipos compartidos
│   ├── supabase/        # Cliente Supabase
│   └── typescript-config/
└── supabase/
    └── migrations/      # SQL migrations (001-008)
```

## Estado

- [x] Fase 1: Auth y Perfiles
- [x] Fase 2: Onboarding y Pairing
- [x] Fase 3: Pulse (check-in emocional)
- [x] Fase 4: Explore (preguntas, quizzes, juegos)
- [x] Fase 5: Insights (analytics semanal)
- [x] Fase 6: Web (landing + app completa)
- [ ] Fase 7: Polish y test con parejas
