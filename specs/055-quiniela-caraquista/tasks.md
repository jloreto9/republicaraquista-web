# Tasks 055 — La Quiniela Caraquista (`pruebas`)

- [x] **T001** — Migración SQL `supabase/migrations/20270102_create_quiniela_tables.sql` (5 tablas aisladas `quiniela_*` con RLS) aplicada en Supabase + tipos en `src/types/quiniela.ts` (`d66b62d`).
- [x] **T002** — Motor puro `src/lib/quiniela-engine.ts` + suite TDD `src/lib/__tests__/quiniela-engine.test.ts` (`db92b2b`).
- [x] **T003** — Sesión `HttpOnly` (`src/lib/quiniela-session.ts`), servicio principal (`src/lib/quiniela-service.ts`) + suite TDD `src/lib/__tests__/quiniela-session.test.ts` (`e77bbfc`).
- [x] **T004** — Liquidación automática *on-demand* idempotente (`src/lib/quiniela-settlement.ts`) + suite TDD `src/lib/__tests__/quiniela-settlement.test.ts` (`aa38111`).
- [x] **T005** — Endpoints API `/api/quiniela/{slate,profile,picks,leaderboard,history}` (`21275c5`).
- [x] **T006** — Exportador Canvas HD `src/lib/quiniela-card-canvas.ts` + `src/components/quiniela/quiniela-export-modal.tsx` (`2993cbf`).
- [x] **T007** — UI `/quiniela`, tarjeta en Home (`QuinielaHomeCard`), enlace en navegación (`nav-data.ts`), verificación ESLint + `npm run build` en verde.
