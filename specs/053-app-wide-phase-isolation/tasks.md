# Tareas 053 — Aislamiento de Fases en Toda la App

- [x] **T001** — Auditar páginas, componentes y API routes respecto al soporte de `phase`.
- [x] **T002** — Crear `src/lib/phase-service.ts` y `src/components/ui/phase-switch.tsx` + docs Spec-Kit.
- [x] **T003** — **Ola 1:** Actualizar `/standings`, `/api/bullpen` y `/pitching` con fase activa automática y switch condicional.
- [x] **T004** — **Ola 2:** Propagar `phase` en `game-feed-service.ts`, `wpa-engine.ts`, `/api/situacional`, `/api/wpa` y `/api/spray`.
- [x] **T005** — **Ola 3:** Default automático de fase en `/individuales`, `/colectivas` y `/matchup` + `phase` en `getBattingStats` dentro de `getDynamicBullpenAndLineups`.
- [x] **T006** — Verificar con `eslint`, `tsc --noEmit`, `npm run build`, documentar `implementation.md` y hacer `commit` + `push`.
