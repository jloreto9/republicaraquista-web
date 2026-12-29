# Tareas 050 — Draft de Refuerzos LVBP 2026–2027 (`/draft`)

## Fase 1 — Especificación, Tipos y Lista Oficial
- [x] `T001` Redactar `specs/050-draft-refuerzos-lvbp/spec.md` con reglas LVBP Capítulo VI (§§6.01–6.04.6) e invariantes.
- [x] `T002` Redactar `specs/050-draft-refuerzos-lvbp/plan.md` con arquitectura, modelo estratégico y rollback.
- [x] `T003` Redactar `specs/050-draft-refuerzos-lvbp/tasks.md`.
- [x] `T004` Crear `src/types/draft.ts` con contratos TypeScript estrictos del dominio de Draft.
- [x] `T005` Crear `src/data/lvbp-draft-official-list.ts` con flags, mapa de equipos eliminados y helpers de normalización/parsing/matching.

## Fase 2 — Navegación y Descubribilidad
- [ ] `T006` Agregar enlace `/draft` en `src/components/layout/nav-data.ts`.
- [ ] `T007` Registrar `/draft` en `src/lib/nav-assistant-catalog.ts` y `src/app/sitemap.ts`.
- [ ] `T008` Añadir franja editorial de acceso a `/draft` en `src/app/page.tsx` y `src/app/standings/page.tsx`.

## Fase 3 — Motor Analítico y Servicio de Datos
- [ ] `T009` Implementar motor puro de Draft (contexto Round Robin, perfiles de necesidad, valoración + bloqueo rival, simulación automática, estado interactivo y comparador de sustituciones).
- [ ] `T010` Implementar servicio server-side `DraftBootstrapPayload` con datos reales de Supabase y detección condicional del Play-In.
- [ ] `T011` Añadir tests unitarios cubriendo orden ascendente, escenarios de Play-In, elegibilidad, bloqueo rival y sustituciones.

## Fase 4 — Interfaz `/draft` y Verificación
- [ ] `T012` Construir ruta `src/app/draft/page.tsx` y componentes UI bajo `DESIGN.md`.
- [ ] `T013` Ejecutar `npx tsc --noEmit`, `npm run lint`, tests unitarios y `npm run build`.
- [ ] `T014` Registrar `specs/050-draft-refuerzos-lvbp/implementation.md` tras convergencia total.
