# Plan Técnico: Archivo Histórico LVBP (1946–2026)

## 1. Arquitectura
- **Capa de acceso (`src/lib/lvbp-history-api.ts`):**
  - Fetch con `AbortSignal.timeout(10_000)`, `next: { revalidate: 86400 }` para datos históricos inmutables, cabecera `X-API-Key`.
  - Mapeo canónico de temporadas (`2024` ↔ `"2024-25"`, `1946` ↔ `"1946"`), fases (`"R"`/`"regular"` ↔ `"09"`, `"D"`/`"round_robin"` ↔ `"08"`, `"F"`/`"final"` ↔ `"00"`), y códigos de equipo históricos (`LEO`→`695`, `MAG`→`696`, `TIB`→`698`, `TIG`→`699`, `CDL`→`693`, `AGU`→`692`, `ANZ`→`694`, `BRA`→`697`, más códigos históricos como `ORI`, `PAM`, `PAS`, `GAV`, `OCC`, etc. con IDs deterministas negativos o mapeo por nombre).
  - Aritmética de pitcheo siempre desde `outs` enteros (`outs / 3`) para evitar deriva de redondeo.
- **Rutas API:**
  - Nuevas: `src/app/api/history/seasons/route.ts`, `src/app/api/history/players/route.ts`, `src/app/api/history/players/[id]/route.ts`.
  - Híbridas (`season <= 2024`): `src/app/api/standings/route.ts`, `src/app/api/stats/batting/route.ts`, `src/app/api/stats/pitching/route.ts`, `src/app/api/stats/fielding/route.ts`, `src/app/api/stats/collective/route.ts`.
- **UI:**
  - `src/lib/constants.ts`: helper `HISTORICAL_SEASONS` (`2026..1946`), `isHistoricalSeason(season)`.
  - `src/context/season-context.tsx`: acepta cualquier temporada válida `1946..2026`, exponiendo `availableSeasons` (moderno `[2026, 2025]`) y `historicalSeasons` (`2026..1946`).
  - `src/components/layout/header.tsx`: según `usePathname()`, muestra el listado completo (`2026..1946`) en `/standings`, `/individuales`, `/colectivas`, `/jugadores` y el listado moderno (`2026..2025`) en el resto.
  - `src/components/stats/individuales-view.tsx` y `src/components/stats/colectivas-view.tsx` (si tiene selector local): sincronizar opciones históricas.
  - `src/components/stats/jugadores-hub.tsx` + `src/components/stats/historical-players-view.tsx`: pestaña/apartado de Jugadores Históricos en `/jugadores`.

## 2. Rollback
- Revertir únicamente los commits de `043-lvbp-historical-archive` (`git revert`); las rutas de `season >= 2025` en Supabase permanecen intactas.
