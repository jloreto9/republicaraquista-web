# Tareas 052 — Eliminación de Rondón y Switch de Fase

- [x] **T001** — Diagnosticar referencias de Rondón y soporte de `phase` en `republicaraquista-web`.
- [x] **T002** — Actualizar `src/types/leones-stats.ts` (tipos de fase, `jan`, quitar `withRondon`/`withoutRondon`).
- [x] **T003** — Eliminar `JOSE_RONDON_ID` en `src/lib/constants.ts` y referencias de `withRondon`/`withoutRondon` en `x-insights-core.ts`, `x-insights-service.ts` y `nav-assistant-catalog.ts`.
- [x] **T004** — Actualizar `src/lib/streaks-service.ts` para aceptar `phase` (default `"regular"`).
- [x] **T005** — Actualizar `src/lib/leones-stats-service.ts`: quitar lógica de Rondón, agregar `getAvailableLeonesPhases` y `resolveActiveLeonesPhase`, propagar `phase` en todas las funciones de `getDashboardTabsData` y agregar conteo de enero (`jan`).
- [x] **T006** — Actualizar `src/components/dashboard/tabs/leones-stats-tab.tsx` (tarjeta `"Pitcheo y decisiones"` sin Rondón, `Ritmo por mes` dinámico con `ENE`).
- [x] **T007** — Actualizar `src/components/dashboard/dashboard-tabs.tsx` con switch condicional de fase vía `<Link>` preservando `?tab=...`.
- [x] **T008** — Actualizar `src/app/page.tsx` para leer `?phase=`, resolver fase activa automática y pasar props a `getDashboardTabsData` y `DashboardTabs`.
- [x] **T009** — Verificar ausencia de referencias residuales, `npx tsc --noEmit`, `npm run lint` y `npm run build` (incluyendo actualización de tests `realtime-postgame-sync.test.ts` y `x-insights.test.ts`).
- [x] **T010** — Documentar `implementation.md`, marcar tareas completas y hacer `git commit` + `git push`.
