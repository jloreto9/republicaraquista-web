# Plan Técnico 050 — Draft de Refuerzos LVBP 2026–2027 (`/draft`)

## 1. Enfoque y Escalera Ponytail
- **Separación de capas:**
  - Contratos de dominio en `src/types/draft.ts`.
  - Estado y normalización de lista oficial en `src/data/lvbp-draft-official-list.ts`.
  - Motor puro (sin I/O) para contexto del Round Robin, necesidades de equipos, valoración intrínseca + ajuste Monumental + bloqueo rival (teoría de juegos), simulación automática y estado interactivo.
  - Servicio server-side para consolidar posiciones, juegos y estadísticas reales de temporada desde Supabase y estado de Play-In desde MLB Stats API.
  - UI cliente en `/draft` respetando `DESIGN.md`.
- **Sin nuevas dependencias:** Reutiliza `lucide-react`, utilidades de Supabase, `resolveFinalLvbpStandings` y tokens Tailwind existentes.

## 2. Arquitectura del Modelo Estratégico
1. **Contexto Round Robin (`RoundRobinContext`):** Ordena los 5 clasificados de forma ascendente según ronda regular (el ganador del Play-In ocupa el slot `5°` si clasificó como `6°`) e identifica los 3 clubes eliminados.
2. **Perfiles de Necesidad (`TeamNeedProfile`):** Evalúa cada club en `SP`, `RP`, `C`, `IF`, `OF` y `DH`, generando pesos `[0..1]` y brechas (`spGap`, `rpGap`, `lineupGap`, `lineupGapsByPos`).
3. **Valoración de Candidatos (`DraftCandidate`):**
   - `intrinsicValue`: producción normalizada ajustada por confianza de muestra.
   - `monumentalFitDelta`: bonificación/penalización por perfil en el Estadio Monumental.
   - `availabilityAtLeonesPick`: probabilidad estimada de que el jugador siga disponible al turno de Leones.
   - `denialValue`: daño evitado frente al rival clasificado que más necesita ese perfil (`topThreatTeamId`).
   - `netImpactScore` y `projectedRuns16G`: impacto neto combinado para 16 juegos de Round Robin.
4. **Elegibilidad (`AvailabilityStatus`):** Prioriza lista oficial (estática o pegada) sobre actividad reciente (`>= 2026-12-14`) y exclusiones manuales.

## 3. Archivos Base (Fase 1)
- `[NEW]` `specs/050-draft-refuerzos-lvbp/spec.md`
- `[NEW]` `specs/050-draft-refuerzos-lvbp/plan.md`
- `[NEW]` `specs/050-draft-refuerzos-lvbp/tasks.md`
- `[NEW]` `src/types/draft.ts`
- `[NEW]` `src/data/lvbp-draft-official-list.ts`

## 4. Guardrails Constitucionales
- Cero modificaciones a esquemas Supabase.
- Cero métricas Statcast/Hawk-Eye y cero exposición de la sigla `ELO`.
- Cero `text-slate-400/500`, glows o `rounded-2xl/3xl`; `font-mono` reservado a datos numéricos.
- Fallback seguro cuando la lista oficial no esté publicada (`OFFICIAL_LIST_PUBLISHED = false`) o falte actividad reciente.

## 5. Rollback
Todos los artefactos viven en `specs/050-draft-refuerzos-lvbp/`, `src/types/draft.ts`, `src/data/lvbp-draft-official-list.ts` y los módulos nuevos de `/draft`. Un único `git revert` revierte limpiamente la entrega.
