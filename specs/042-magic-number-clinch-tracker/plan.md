# Plan Técnico 042: Rastreador de Números Mágicos, Eliminación y Escenarios de Clasificación LVBP

**Slug:** `042-magic-number-clinch-tracker`  
**Fecha:** 2026-12-07

---

## 1. Estrategia y Fuente de Verdad

Siguiendo las reglas de fuente única de verdad (`CLAUDE.md`) y minimalismo (`Ponytail`):
- **Motor puro y sin efectos colaterales (`src/lib/magic-numbers-engine.ts`):** Toda la aritmética de Números Mágicos (`56 + 1 - W - L_rival`), Eliminación (`E#`), desempate H2H (`-1 en empate directo` sin mutar el oficial), rango posible de posiciones, `minPathText`, fecha mínima, escenarios del día y proyección día a día con PRNG determinístico vive en un único módulo puro en TypeScript, fácil de probar en aislamiento y reutilizable tanto en Server Components como en la API.
- **Reutilización de la fuente canónica de juegos (`src/lib/supabase.ts`):** `getMagicNumbersContext(season)` consume `getCanonicalSeasonGames(season, "regular")` (que ya reconcilia Supabase + MLB Stats API con caché y deduplicación por `gamePk`), normalizando fechas a `VET (UTC-4)` y usando [`src/data/lvbp_full_calendar_2026_27.json`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/data/lvbp_full_calendar_2026_27.json) únicamente como respaldo para fechas futuras faltantes.
- **Enriquecimiento no disruptivo en `/api/standings`:** Agregar `magicNumbers` en la respuesta de fase regular sin alterar las claves existentes (`success`, `season`, `phase`, `count`, `data`).
- **UI determinística y modular:**
  - `StandingsTable` recibe el mapa o resumen de `M#` de forma opcional para mostrar únicamente el número mágico determinístico (`M#`, `CL`, `EL`), manteniendo la tabla oficial libre de Monte Carlo e iteraciones.
  - `MagicNumbersCard` encapsula la nueva pestaña **"Números Mágicos"** en `/standings?tab=magic`.
  - `app/page.tsx` reutiliza el mismo cálculo del servidor para mostrar la franja resumen de Leones del Caracas (`695`) y poblar `M#` en el preview de tabla.

---

## 2. Arquitectura y Flujo de Datos

```text
[src/lib/supabase.ts]
   └─ getMagicNumbersContext(season) -> MagicNumbersContext
        ├─ getCanonicalSeasonGames(season, "regular") ──► playedGames, H2H, fecha VET (UTC-4)
        └─ fallback: src/data/lvbp_full_calendar_2026_27.json ──► scheduledGames, remainingPairs
              │
              ▼
[src/lib/magic-numbers-engine.ts (motor puro)] ◄──── [src/types/magic-numbers.ts]
   └─ computeMagicNumbersReport(...) -> MagicNumbersReport
        ├─ Oficial M# = 56 + 1 - W - L_rival (firstPlace, top4, top5, top6)
        ├─ Eliminación E# = 56 + 1 - W_umbral - L
        ├─ H2H no mutante: h2hAdjustedMagicNumber ("-1 en empate directo")
        ├─ Rango posible (bestPossibleRank .. worstPossibleRank), compactTop4 & minPathText
        ├─ earliestPossibleDate & todayScenarios (VET UTC-4)
        └─ Day-by-Day Probable Clinch Date (mulberry32 con semilla fija -> P50 y P25–P75)
              │
              ├──────────────────────────────────────────────────┐
              ▼                                                  ▼
[API: src/app/api/standings/route.ts]               [Server Pages & UI]
   └─ phase === "regular" -> adjunta magicNumbers    ├─ src/app/standings/page.tsx (?tab=magic)
                                                     │    └─ StandingsView -> StandingsTable (M#)
                                                     │                    -> MagicNumbersCard
                                                     └─ src/app/page.tsx
                                                          ├─ Franja resumen Leones (695)
                                                          └─ StandingsTable preview (M#)
```

---

## 3. Archivos Afectados

### Capa A — Contratos y Motor Puro (`core-engine`)
- `src/types/magic-numbers.ts` *(nuevo)*: interfaces para metas LVBP, métricas por equipo/meta, escenarios diarios y proyección probable.
- `src/lib/magic-numbers-engine.ts` *(nuevo)*: motor determinístico completo + PRNG con semilla fija para ventana probable día a día.
- `src/lib/__tests__/magic-numbers.test.ts` *(nuevo)*: suite unitaria cubriendo fórmulas LVBP, H2H, escenarios diarios, VET UTC-4, determinismo y casos borde.

### Capa B — Datos y API (`core-engine`)
- `src/lib/supabase.ts`: exportación de `getMagicNumbersContext` reutilizando `getCanonicalSeasonGames` + respaldo de `src/data/lvbp_full_calendar_2026_27.json` con normalización VET (UTC-4).
- `src/app/api/standings/route.ts`: incorporación de `magicNumbers` en respuestas de fase `"regular"`.

### Capa C — Interfaz de Usuario (`ui-polish`)
- `src/components/standings/magic-numbers-card.tsx` *(nuevo)*: vista completa de la pestaña **"Números Mágicos"**.
- `src/components/standings/standings-table.tsx`: columna determinística `M#` en móvil y escritorio sin datos Monte Carlo.
- `src/components/standings/standings-view.tsx`: nueva pestaña `"Números Mágicos"` y estado inicial sincronizado con `initialTab` (`?tab=magic`).
- `src/app/standings/page.tsx`: lectura de `searchParams` (`?tab=magic`), carga de contexto de Números Mágicos y paso de props a `StandingsView`.
- `src/app/page.tsx`: franja resumen de Número Mágico de Leones del Caracas y columna `M#` en preview de posiciones.

### Capa D — Documentación Spec-Kit (`specs`)
- `specs/042-magic-number-clinch-tracker/{spec.md, plan.md, tasks.md, implementation.md}`.

---

## 4. Plan de Rollback

1. Las props nuevas en `StandingsTable` y `StandingsView` son opcionales o tienen valores por defecto seguros (`"standings"` si `tab` es inválido o ausente), preservando la visualización estándar si falla la carga de `magicNumbers`.
2. El campo `magicNumbers` en `GET /api/standings` es aditivo; los clientes existentes que solo leen `data` continúan funcionando sin cambios.
3. No existen migraciones de base de datos ni mutaciones de esquema en Supabase (`games`, `standings`, etc.); cualquier reversión se ejecuta limpiamente con `git revert` o eliminando los archivos nuevos de Spec 042.
