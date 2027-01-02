# La Quiniela Caraquista Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar **La Quiniela Caraquista** (`/quiniela`) en `republicaraquista-web` (rama `pruebas`) para pronosticar ganadores de la jornada LVBP y el Reto Leones, con alias instantáneo sin registro, puntaje "Vence al Modelo", liquidación automática *on-demand* en Supabase, modo práctica en días libres y tarjeta compartible Canvas HD.

**Architecture:** 5 tablas aisladas `quiniela_*` en Supabase (sin modificar ninguna tabla deportiva existente) con escritura exclusiva desde Route Handlers de Next.js usando `supabaseAdmin` y sesión en cookie `HttpOnly`. El motor de puntaje y reglas vive en módulos puros TypeScript testeados con `tsx` + `node:assert/strict`, la liquidación corre *on-demand* de forma idempotente con cooldown de 60s al consultar `/api/quiniela/slate` o `/api/quiniela/leaderboard`, y la UI reutiliza la estética Dark Navy + Dorado Leones y el patrón Canvas HD de `probabilidades-card-canvas.ts`.

**Tech Stack:** Next.js 16.3.6 (App Router), React 19.2.8, TypeScript, Tailwind CSS v4, Supabase PostgreSQL (`@supabase/supabase-js`), `lucide-react`, `node:assert/strict` (`tsx`).

**Spec:** [`specs/055-quiniela-caraquista/spec.md`](file:///c:/Users/Administrator/Projets/republicaraquista-web/specs/055-quiniela-caraquista/spec.md)

## Global Constraints

- **Rama obligatoria:** Todo commit, migración y prueba se realiza exclusivamente en la rama `pruebas` (nunca en `main`).
- **Idioma y tono:** 100% español deportivo nativo. Prohibido exponer "ELO", "sabermétrico/a", "sabermetría", jerga de apuestas o emojis como iconos (usar `lucide-react`).
- **Convención de temporada:** Temporada 2025–2026 = `season = 2025`; 2026–2027 = `season = 2026`. Fases oficiales unificadas (`R`, `F`, `L`, `W` / Regular, Comodín, Round Robin, Final).
- **Aislamiento Supabase:** Cero alteraciones a `games`, `batting_stats`, `pitching_stats`, `teams` ni `players`. Solo tablas nuevas `quiniela_*` con RLS habilitado y escritura bloqueada para `anon`.
- **Seguridad de sesión:** Token de dispositivo únicamente en cookie `HttpOnly; Secure; SameSite=Lax` (180 días); nunca guardar ni duplicar el token en `localStorage`, ni exponer `token_hash` en respuestas o vistas públicas.
- **Dependencias:** Cero librerías nuevas en `package.json`.
- **Verificación:** Toda tarea debe pasar sus tests (`npx tsx ...`), y al final `npm run lint` y `npm run build` en verde.

## Review Focus

1. **Doble liquidación bajo tráfico concurrente:** dos requests simultáneos a `/api/quiniela/leaderboard` justo al finalizar un juego no deben sumar puntos dos veces en `quiniela_season_stats` ni en `quiniela_daily_scores` → cubierto con actualización condicional `WHERE status = 'pending'` y recálculo desde `quiniela_daily_scores` (Task 4).
2. **Juego de Leones `Final` sin `batting_stats` aún sincronizado:** si `games.status = 'Final'` pero `batting_stats` todavía tiene 0 filas para ese `game_id`, `leones_hr` no debe liquidarse erróneamente como `No` → fallback al boxscore MLB Stats API y, si no está listo, mantener `leones_hr` en `'pending'` (Task 4).
3. **Doble juego (doubleheader) de Leones en la misma fecha:** solo el Juego 1 recibe los 2 props de Reto Leones; el Juego 2 solo participa como pick de ganador → cubierto en `selectRetoLeonesGameId` (Task 2 y Task 3).
4. **Pick enviado después del primer lanzamiento:** aunque el usuario haya cargado la página antes del juego y envíe el formulario 1 minuto después del playball, el servidor rechaza ese `game_id` individual sin rechazar los demás juegos aún abiertos de la misma jornada (Task 2 y Task 5).
5. **Picks parciales y juegos `void`:** un usuario que llega tarde y acierta 2/2 de 4 juegos válidos no recibe bono de Jornada Perfecta (+20), pero sí extiende su racha; un usuario que solo votó en el Reto Leones (0 ganadores) no extiende ni rompe su racha; un juego suspendido sin terminar antes de las 10:00 AM VET del día siguiente pasa a `void` sin romper rachas (Task 2 y Task 4).

---

## File Structure

- `supabase/migrations/20270102_create_quiniela_tables.sql` — Esquema DDL + índices + políticas RLS de las 5 tablas `quiniela_*`.
- `src/types/quiniela.ts` — Contratos TypeScript compartidos (API, motor, UI y tarjeta Canvas).
- `src/lib/quiniela-engine.ts` — Motor puro determinístico (fórmula de puntos, Reto Leones, Jornada Perfecta, rachas, rangos, cierre por juego, validación de alias, selección de Juego 1 en doubleheader).
- `src/lib/__tests__/quiniela-engine.test.ts` — Suite unitaria TDD del motor puro.
- `src/lib/quiniela-session.ts` — Generación/hash SHA-256 de token, lectura/escritura de cookie `HttpOnly` y rate-limiter en memoria por IP.
- `src/lib/__tests__/quiniela-session.test.ts` — Suite unitaria TDD de sesión, hashing y rate limit.
- `src/lib/quiniela-service.ts` — Consultas Supabase, congelamiento diario en `quiniela_game_lines` desde `probabilidades-service.ts`, consenso de comunidad, registro de perfil/picks y modo práctica histórico.
- `src/lib/quiniela-settlement.ts` — Liquidación automática *on-demand* idempotente con cooldown de 60s, corte 10:00 AM VET para `void`, consulta de HR de Leones con fallback a MLB Stats API y agregación de `quiniela_daily_scores` / `quiniela_season_stats`.
- `src/lib/__tests__/quiniela-settlement.test.ts` — Suite unitaria TDD de idempotencia, `void`, fallback HR y recálculo de rachas.
- `src/app/api/quiniela/slate/route.ts` — `GET` jornada activa (o modo práctica), líneas congeladas, picks propios y consenso.
- `src/app/api/quiniela/profile/route.ts` — `GET` perfil actual / `POST` crear alias instantáneo y emitir cookie `HttpOnly`.
- `src/app/api/quiniela/picks/route.ts` — `POST` guardar/actualizar picks abiertos (valida cierre por juego y selección).
- `src/app/api/quiniela/leaderboard/route.ts` — `GET` ranking semanal (7 días) o de temporada + posición del usuario actual.
- `src/app/api/quiniela/history/route.ts` — `GET` historial de jornadas y picks del usuario actual.
- `src/lib/quiniela-card-canvas.ts` — Generador Canvas HD (`1080×1350`) para *"Mis Picks de Hoy"* (pre-juego) y *"Mi Resultado"* (post-juego).
- `src/components/quiniela/quiniela-export-modal.tsx` — Modal de previsualización, descarga PNG y Web Share API.
- `src/components/quiniela/quiniela-alias-modal.tsx` — Modal compacto de alias instantáneo al guardar por primera vez.
- `src/components/quiniela/quiniela-view.tsx` — Vista interactiva principal de `/quiniela` (Jornada Hoy, Reto Leones, Tabla, Historial y Modo Práctica).
- `src/app/quiniela/page.tsx` — Página Server Component de `/quiniela` con metadata SEO en español.
- `src/components/dashboard/quiniela-home-card.tsx` — Tarjeta compacta de acceso rápido para el Home (`dashboard`).
- `src/components/layout/nav-data.ts` — Agregar enlace `/quiniela` en navegación.
- `src/app/page.tsx` — Integrar `QuinielaHomeCard` en el Centro de Mando.

---

### Task 1: Migración SQL en Supabase y Tipos de Dominio

**Files:**
- Create: `supabase/migrations/20270102_create_quiniela_tables.sql`
- Create: `src/types/quiniela.ts`

**Interfaces:**
- Consumes: ninguna tarea previa.
- Produces:
  - Tablas Supabase `quiniela_profiles`, `quiniela_season_stats`, `quiniela_game_lines`, `quiniela_picks`, `quiniela_daily_scores`.
  - Tipos exportados en `src/types/quiniela.ts`: `QuinielaPickType`, `QuinielaPickStatus`, `QuinielaRankId`, `QuinielaRankInfo`, `QuinielaProfileSummary`, `QuinielaGameLine`, `QuinielaSlateGame`, `QuinielaRetoLeones`, `QuinielaUserPick`, `QuinielaSlateResponse`, `QuinielaLeaderboardEntry`, `QuinielaLeaderboardResponse`, `QuinielaHistoryDay`, `QuinielaPracticeResult`.

- [ ] **Step 1: Crear migración SQL `supabase/migrations/20270102_create_quiniela_tables.sql`**

Definir las 5 tablas exactas de Spec §7:
- `quiniela_profiles (id uuid PK default gen_random_uuid(), alias text NOT NULL, token_hash text NOT NULL UNIQUE, created_at timestamptz default now(), updated_at timestamptz default now())` + índice único `CREATE UNIQUE INDEX quiniela_profiles_alias_lower_idx ON quiniela_profiles (lower(alias))` + `CHECK (char_length(alias) BETWEEN 3 AND 20)`.
- `quiniela_season_stats (profile_id uuid FK, season int, total_points int default 0, current_streak int default 0, best_streak int default 0, correct_picks int default 0, total_picks int default 0, updated_at timestamptz default now(), PRIMARY KEY (profile_id, season))` + índice `(season, total_points DESC)`.
- `quiniela_game_lines (game_id bigint PK, season int NOT NULL, game_date date NOT NULL, home_win_prob numeric(4,3) NOT NULL, away_win_prob numeric(4,3) NOT NULL, leones_total_line numeric(4,1), locked_at timestamptz default now())` + índice `(season, game_date)`.
- `quiniela_picks (id uuid PK default gen_random_uuid(), profile_id uuid FK, season int NOT NULL, game_date date NOT NULL, game_id bigint NOT NULL, pick_type text CHECK (pick_type IN ('winner','leones_total','leones_hr')), selection text NOT NULL, locked_prob numeric(4,3), locked_line numeric(4,1), status text default 'pending' CHECK (status IN ('pending','won','lost','void')), points_awarded int default 0, settled_at timestamptz, created_at timestamptz default now(), updated_at timestamptz default now(), UNIQUE (profile_id, game_id, pick_type))` + índices `(status, game_id)` y `(game_date, game_id, pick_type)`.
- `quiniela_daily_scores (profile_id uuid FK, season int NOT NULL, game_date date NOT NULL, points int default 0, perfect_day_bonus int default 0, winners_correct int default 0, winners_total int default 0, scheduled_valid_games int default 0, leones_props_correct int default 0, PRIMARY KEY (profile_id, season, game_date))` + índice `(season, game_date)`.
- Habilitar `ROW LEVEL SECURITY` en las 5 tablas. No crear políticas de escritura para `anon`/`authenticated`; exponer lectura pública únicamente en `quiniela_season_stats`, `quiniela_game_lines`, `quiniela_daily_scores` (manteniendo `quiniela_profiles` y `quiniela_picks` solo vía `service_role` para no exponer `token_hash` ni picks ajenos antes de cierre).

- [ ] **Step 2: Aplicar la migración en Supabase (proyecto de `republicaraquista-web`)**

Ejecutar la migración con Supabase MCP (`apply_migration`) y verificar con `list_tables` que existen las 5 tablas `quiniela_*` sin tocar tablas deportivas.

- [ ] **Step 3: Crear `src/types/quiniela.ts` con todos los tipos del contrato**

Definir los tipos exactos listados en **Interfaces → Produces**, usando nombres en inglés para propiedades TS y etiquetas visibles en español en la UI.

- [ ] **Step 4: Verificar compilación de tipos**

Run: `npx tsc --noEmit`
Expected: PASS (0 errores de TypeScript).

- [ ] **Step 5: Commit en rama `pruebas`**

```bash
git add supabase/migrations/20270102_create_quiniela_tables.sql src/types/quiniela.ts
git commit -m "feat(quiniela): crear migración de tablas aisladas y tipos de dominio"
```

---

### Task 2: Motor Puro de Puntaje, Reglas y Validaciones

**Files:**
- Create: `src/lib/quiniela-engine.ts`
- Test: `src/lib/__tests__/quiniela-engine.test.ts`

**Interfaces:**
- Consumes: `src/types/quiniela.ts` (`QuinielaPickStatus`, `QuinielaRankInfo`).
- Produces (`src/lib/quiniela-engine.ts`):
  - `LEONES_TEAM_ID = 695`
  - `RETO_LEONES_POINTS = 15`
  - `PERFECT_DAY_BONUS = 20`
  - `PERFECT_DAY_MIN_GAMES = 3`
  - `calculateWinnerPoints(prob: number): number`
  - `normalizeTotalLine(expectedTotalRuns: number | null | undefined): number`
  - `resolveCaraquistaRank(totalPoints: number): QuinielaRankInfo`
  - `validateAlias(raw: string): { valid: true; normalized: string } | { valid: false; error: string }`
  - `isGameLockedForPicks(game: { status?: string | null; gameDatetime?: string | null }, nowMs?: number): boolean`
  - `selectRetoLeonesGameId(games: Array<{ id: number; homeTeamId: number; awayTeamId: number; gameDatetime?: string | null }>): number | null`
  - `evaluateWinnerPick(selection: string, homeTeamId: number, awayTeamId: number, homeScore: number, awayScore: number, lockedProb: number): { status: QuinielaPickStatus; points: number }`
  - `evaluateLeonesTotalPick(selection: "over" | "under", totalRuns: number, lockedLine: number): { status: QuinielaPickStatus; points: number }`
  - `evaluateLeonesHrPick(selection: "yes" | "no", leonesHrCount: number): { status: QuinielaPickStatus; points: number }`
  - `computeDailyBonusAndStreak(days: Array<{ gameDate: string; winnersCorrect: number; winnersTotal: number; scheduledValidGames: number }>): { currentStreak: number; bestStreak: number; perfectDayDates: Set<string> }`

- [ ] **Step 1: Escribir los tests fallidos en `src/lib/__tests__/quiniela-engine.test.ts`**

Cubrir con `node:assert/strict`:
- `calculateWinnerPoints`: `0.70 -> 13`, `0.54 -> 15`, `0.50 -> 16`, `0.46 -> 17`, `0.30 -> 19`; clamping en `[0.15, 0.85]` (`0.02 -> 22`, `0.99 -> 10`).
- `normalizeTotalLine`: `9.2 -> 9.5`, `9.0 -> 9.5`, `8.7 -> 8.5`, `null -> 9.5`.
- `resolveCaraquistaRank`: `0 -> Novato`, `100 -> Titular`, `250 -> Cuarto Bate`, `500 -> Mánager`, `900 -> Salón de la Fama`.
- `validateAlias`: acepta `jorge_leones`, rechaza `< 3` o `> 20` chars, espacios/caracteres especiales y lista básica de términos ofensivos.
- `isGameLockedForPicks`: abierto si `status = "Scheduled"` y `now < gameDatetime`; cerrado si `now >= gameDatetime` (incluso 1 ms después) o si `status = "In Progress"` / `"Final"`.
- `selectRetoLeonesGameId` (Review Focus #3): en doubleheader de Leones (2 juegos el mismo día), retorna el `id` del Juego 1 (menor `gameDatetime`, desempate por menor `id`); retorna `null` si Leones no juega ese día.
- `evaluateWinnerPick`, `evaluateLeonesTotalPick`, `evaluateLeonesHrPick`: aciertos y fallos con puntos exactos (`+15` para ambos props).
- `computeDailyBonusAndStreak` (Review Focus #5):
  - 4/4 de 4 juegos válidos → Jornada Perfecta (`perfectDayDates` contiene la fecha).
  - 2/2 de 4 juegos válidos (llegó tarde) → NO es Jornada Perfecta, pero SÍ extiende racha (`>= 50%`).
  - 0 ganadores votados (solo Reto Leones) → NO extiende ni rompe la racha.
  - Día con todos los juegos `void` (`scheduledValidGames === 0`) → NO rompe la racha.
  - Día con 1/4 aciertos (`25% < 50%`) → reinicia `currentStreak` a `0` preservando `bestStreak`.

- [ ] **Step 2: Ejecutar los tests para verificar que fallan**

Run: `npx tsx src/lib/__tests__/quiniela-engine.test.ts`
Expected: FAIL (módulo `../quiniela-engine` no existe).

- [ ] **Step 3: Implementar `src/lib/quiniela-engine.ts`**

Implementar todas las funciones puras exactas de **Interfaces → Produces** con la fórmula `Math.round(8 + (1 - clampedProb) * 16)` y las tablas de rangos de Spec §6.4.

- [ ] **Step 4: Ejecutar tests y confirmar que pasan**

Run: `npx tsx src/lib/__tests__/quiniela-engine.test.ts`
Expected: PASS (todos los casos en verde).

- [ ] **Step 5: Commit en rama `pruebas`**

```bash
git add src/lib/quiniela-engine.ts src/lib/__tests__/quiniela-engine.test.ts
git commit -m "feat(quiniela): implementar motor puro de puntaje, rachas y validaciones"
```

---

### Task 3: Sesión `HttpOnly`, Servicio de Jornada, Líneas Congeladas y Modo Práctica

**Files:**
- Create: `src/lib/quiniela-session.ts`
- Create: `src/lib/quiniela-service.ts`
- Test: `src/lib/__tests__/quiniela-session.test.ts`

**Interfaces:**
- Consumes: `src/lib/supabase.ts` (`supabaseAdmin`, `supabase`), `src/lib/probabilidades-service.ts` (`getDailyProjectionCard`), `src/lib/utils.ts` (`getVenezuelanToday`, `getVenezuelanDate`), `src/lib/constants.ts` (`getActiveSeason`, `getTeam`), `src/lib/quiniela-engine.ts`.
- Produces:
  - `src/lib/quiniela-session.ts`:
    - `QUINIELA_COOKIE_NAME = "rc_quiniela_token"`
    - `generateDeviceToken(): string`
    - `hashDeviceToken(token: string): string`
    - `buildSessionCookieHeader(token: string, isProd: boolean): { name: string; value: string; httpOnly: true; secure: boolean; sameSite: "lax"; path: "/"; maxAge: number }`
    - `checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean`
  - `src/lib/quiniela-service.ts`:
    - `getProfileByToken(token: string | null, season: number): Promise<QuinielaProfileSummary | null>`
    - `createProfileWithAlias(alias: string, season: number): Promise<{ profile: QuinielaProfileSummary; token: string }>`
    - `getOrFreezeDailyLines(season: number, gameDate: string, games: SlateGameInput[]): Promise<Map<number, QuinielaGameLine>>`
    - `getQuinielaSlate(season: number, profileId: string | null, targetDate?: string): Promise<QuinielaSlateResponse>`
    - `saveUserPicks(profileId: string, season: number, picks: SavePickInput[]): Promise<{ savedCount: number; rejectedGameIds: number[] }>`
    - `getQuinielaLeaderboard(season: number, scope: "season" | "weekly", profileId: string | null): Promise<QuinielaLeaderboardResponse>`
    - `getQuinielaHistory(season: number, profileId: string): Promise<QuinielaHistoryDay[]>`

- [ ] **Step 1: Escribir tests fallidos en `src/lib/__tests__/quiniela-session.test.ts`**

Verificar:
- `generateDeviceToken()` produce UUID v4 único; `hashDeviceToken(t)` es determinístico SHA-256 hex de 64 chars y distinto al token plano.
- `buildSessionCookieHeader(token, true)` exige `httpOnly: true`, `secure: true`, `sameSite: "lax"`, `maxAge: 180 * 24 * 60 * 60`.
- `checkRateLimit` permite hasta `maxRequests` dentro de `windowMs` y rechaza el siguiente.

- [ ] **Step 2: Ejecutar tests para verificar que fallan**

Run: `npx tsx src/lib/__tests__/quiniela-session.test.ts`
Expected: FAIL (módulo no existe).

- [ ] **Step 3: Implementar `src/lib/quiniela-session.ts`**

Usar `node:crypto` (`randomUUID`, `createHash("sha256")`) y un `Map<string, { count: number; resetAt: number }>` acotado para rate limiting en memoria.

- [ ] **Step 4: Ejecutar tests de sesión y verificar que pasan**

Run: `npx tsx src/lib/__tests__/quiniela-session.test.ts`
Expected: PASS.

- [ ] **Step 5: Implementar `src/lib/quiniela-service.ts`**

Detalles clave que el spec fija:
- `getOrFreezeDailyLines`: consulta `quiniela_game_lines` para `game_date`; para los `game_id` faltantes lee `getDailyProjectionCard` de `probabilidades-service.ts` (con fallback `0.50` / `9.5` si falla) e inserta con `upsert(..., { onConflict: "game_id", ignoreDuplicates: true })`.
- `getQuinielaSlate`: consulta juegos LVBP de `getVenezuelanToday()` en `games` (todas las fases oficiales). Si no hay juegos hoy, resuelve la **última fecha jugada** con `status = 'Final'` y devuelve `mode: "practice"` con los partidos y resultado real oculto para el Modo Práctica (Spec §5.4). Incluye porcentaje de consenso comunitario por juego (solo visible para juegos donde el usuario ya votó o que ya cerraron).
- `saveUserPicks`: consulta el estado actual de cada `game_id` en `games`; rechaza individualmente los juegos cerrados (`isGameLockedForPicks`) devolviéndolos en `rejectedGameIds`, valida `selection` y que `leones_total`/`leones_hr` solo se acepten para `selectRetoLeonesGameId`, y hace `upsert` con `locked_prob`/`locked_line` tomados de `quiniela_game_lines`.

- [ ] **Step 6: Verificar tipos y commit en rama `pruebas`**

Run: `npx tsc --noEmit`
Expected: PASS.

```bash
git add src/lib/quiniela-session.ts src/lib/quiniela-service.ts src/lib/__tests__/quiniela-session.test.ts
git commit -m "feat(quiniela): añadir sesión HttpOnly, snapshot de líneas y servicio principal"
```

---

### Task 4: Motor de Liquidación Automática *On-Demand* Idempotente

**Files:**
- Create: `src/lib/quiniela-settlement.ts`
- Test: `src/lib/__tests__/quiniela-settlement.test.ts`

**Interfaces:**
- Consumes: `src/lib/supabase.ts` (`supabaseAdmin`), `src/lib/quiniela-engine.ts`.
- Produces (`src/lib/quiniela-settlement.ts`):
  - `shouldVoidUnfinishedGame(gameDate: string, status: string | null | undefined, nowMs?: number): boolean`
  - `settlePendingQuinielaPicksIfNeeded(season: number, options?: { force?: boolean }): Promise<{ settledPicks: number; affectedProfiles: number }>`
  - `recomputeProfileDailyAndSeasonStats(profileId: string, season: number, affectedDates: string[]): Promise<void>`

- [ ] **Step 1: Escribir tests fallidos en `src/lib/__tests__/quiniela-settlement.test.ts`**

Cubrir con `node:assert/strict` (inyectando adaptadores de datos en helpers testeables):
- `shouldVoidUnfinishedGame`: un juego del `2026-11-10` con `status = 'Postponed'` o `'Suspended'` antes de las `10:00 AM VET` del `2026-11-11` (`14:00Z`) retorna `false`; a las `10:01 AM VET` (`14:01Z`) retorna `true`. Un juego `'Final'` o `'Completed Early'` siempre retorna `false`.
- **Idempotencia (Review Focus #1):** liquidar dos veces el mismo conjunto de picks solo premia filas `'pending'` una vez y recalcula `quiniela_daily_scores` / `quiniela_season_stats` desde los picks liquidados (resultado idéntico en la segunda corrida).
- **Fallback HR Leones (Review Focus #2):** cuando `batting_stats` tiene 0 filas para el juego de Leones `Final` y el fetcher MLB Stats API falla/no está listo, `winner` y `leones_total` se liquidan pero `leones_hr` permanece `'pending'` (no se marca erróneamente como `lost`); cuando el fallback devuelve `hr >= 1`, liquida `'won'` para `'yes'`.

- [ ] **Step 2: Ejecutar tests para verificar que fallan**

Run: `npx tsx src/lib/__tests__/quiniela-settlement.test.ts`
Expected: FAIL (módulo no existe).

- [ ] **Step 3: Implementar `src/lib/quiniela-settlement.ts`**

Detalles críticos:
- Cooldown en memoria de 60 segundos (`LAST_SETTLE_CHECK_MS`) saltable con `options.force`.
- Actualización condicional en `quiniela_picks` usando `.eq("id", pick.id).eq("status", "pending")` para evitar doble escritura concurrente.
- Para `leones_hr`, consultar `batting_stats` (`game_id`, `team_id = 695`); si hay 0 filas, intentar fetch con `AbortSignal.timeout(5000)` a `https://statsapi.mlb.com/api/v1/game/${gamePk}/boxscore` leyendo `teams.{home|away}.teamStats.batting.homeRuns`; si sigue sin datos, omitir liquidación de `leones_hr` en esta pasada.
- Recalcular `quiniela_daily_scores` y `quiniela_season_stats` a partir de la fuente de verdad (`quiniela_picks` liquidados + `computeDailyBonusAndStreak`), garantizando idempotencia total.

- [ ] **Step 4: Ejecutar tests y confirmar que pasan**

Run: `npx tsx src/lib/__tests__/quiniela-settlement.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit en rama `pruebas`**

```bash
git add src/lib/quiniela-settlement.ts src/lib/__tests__/quiniela-settlement.test.ts
git commit -m "feat(quiniela): implementar liquidación automática on-demand idempotente"
```

---

### Task 5: Route Handlers de API (`/api/quiniela/*`)

**Files:**
- Create: `src/app/api/quiniela/slate/route.ts`
- Create: `src/app/api/quiniela/profile/route.ts`
- Create: `src/app/api/quiniela/picks/route.ts`
- Create: `src/app/api/quiniela/leaderboard/route.ts`
- Create: `src/app/api/quiniela/history/route.ts`

**Interfaces:**
- Consumes: `src/lib/quiniela-session.ts`, `src/lib/quiniela-service.ts`, `src/lib/quiniela-settlement.ts`, `src/lib/constants.ts` (`getActiveSeason`).
- Produces:
  - `GET /api/quiniela/slate` → `QuinielaSlateResponse` (dispara `settlePendingQuinielaPicksIfNeeded` antes de responder)
  - `GET /api/quiniela/profile` → `{ profile: QuinielaProfileSummary | null }`
  - `POST /api/quiniela/profile` (body `{ alias: string }`) → `{ profile }` + `Set-Cookie` `HttpOnly` (rate limit 5/hora por IP)
  - `POST /api/quiniela/picks` (body `{ picks: SavePickInput[] }`) → `{ savedCount, rejectedGameIds }` (requiere cookie válida; rate limit 30/min por IP)
  - `GET /api/quiniela/leaderboard?scope=season|weekly` → `QuinielaLeaderboardResponse` (dispara `settlePendingQuinielaPicksIfNeeded`)
  - `GET /api/quiniela/history` → `{ days: QuinielaHistoryDay[] }`

- [ ] **Step 1: Implementar los 5 Route Handlers**

Todos con `export const dynamic = "force-dynamic"`, `Cache-Control: no-store` en endpoints con datos del usuario, validación explícita de body y códigos HTTP claros (`400` alias inválido, `401` sin perfil, `409` alias ya en uso, `429` límite de peticiones).

- [ ] **Step 2: Verificar compilación de tipos y lint en las rutas**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit en rama `pruebas`**

```bash
git add src/app/api/quiniela/
git commit -m "feat(quiniela): exponer endpoints API de jornada, perfil, picks, tabla e historial"
```

---

### Task 6: Exportador de Tarjeta Compartible Canvas HD

**Files:**
- Create: `src/lib/quiniela-card-canvas.ts`
- Create: `src/components/quiniela/quiniela-export-modal.tsx`

**Interfaces:**
- Consumes: `src/types/quiniela.ts` (`QuinielaProfileSummary`, `QuinielaSlateGame`, `QuinielaRetoLeones`, `QuinielaUserPick`), `src/lib/constants.ts` (`getTeam`).
- Produces:
  - `renderQuinielaCardCanvas(input: QuinielaCardRenderInput): Promise<HTMLCanvasElement>`
  - `QuinielaExportModal` component (`isOpen`, `onClose`, `mode: "pre-game" | "post-game"`, `data`).

- [ ] **Step 1: Implementar `src/lib/quiniela-card-canvas.ts`**

Renderizar tarjeta HD (`1080×1350`, formato óptimo para X y WhatsApp) con paleta Dark Navy (`#070D19`) + Dorado Leones (`#D4AF37`), branding `REPUBLICARAQUISTAPP` (sin mención de "ELO" ni "sabermétrico"):
- **Pre-Juego ("MIS PICKS DE HOY"):** Alias, rango, racha, lista de picks con logos/abreviaturas LVBP, Reto Leones elegido y puntos potenciales totales.
- **Post-Juego ("MI RESULTADO DE LA JORNADA"):** Puntos ganados, fracción de aciertos (`3/4 + Reto Leones`), posición actual en la Tabla y racha activa.

- [ ] **Step 2: Implementar `src/components/quiniela/quiniela-export-modal.tsx`**

Previsualización en vivo del canvas, botón **"Descargar PNG"** y botón **"Compartir"** (usando `navigator.share` con archivo PNG si el navegador lo soporta y fallback a descarga).

- [ ] **Step 3: Verificar tipos y commit en rama `pruebas`**

Run: `npx tsc --noEmit`
Expected: PASS.

```bash
git add src/lib/quiniela-card-canvas.ts src/components/quiniela/quiniela-export-modal.tsx
git commit -m "feat(quiniela): añadir exportador de tarjeta compartible Canvas HD"
```

---

### Task 7: UI de `/quiniela`, Tarjeta en Home, Navegación y Verificación Final

**Files:**
- Create: `src/components/quiniela/quiniela-alias-modal.tsx`
- Create: `src/components/quiniela/quiniela-view.tsx`
- Create: `src/app/quiniela/page.tsx`
- Create: `src/components/dashboard/quiniela-home-card.tsx`
- Modify: `src/components/layout/nav-data.ts`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: Endpoints `/api/quiniela/*`, `QuinielaExportModal`, `src/types/quiniela.ts`.
- Produces: Ruta `/quiniela`, tarjeta `QuinielaHomeCard` en `/`, enlace en navegación.

- [ ] **Step 1: Implementar `src/components/quiniela/quiniela-alias-modal.tsx`**

Modal compacto en español para elegir alias (3–20 chars) al guardar por primera vez, mostrando la nota breve de que la sesión queda vinculada al navegador actual y validando errores `400`/`409` en línea.

- [ ] **Step 2: Implementar `src/components/quiniela/quiniela-view.tsx` y `src/app/quiniela/page.tsx`**

Seguir el boceto de Spec §5.2 y `DESIGN.md`:
- Encabezado con alias, Rango Caraquista, puntos y racha (o invitación rápida si aún no tiene alias).
- 3 pestañas: **Jornada Hoy** (o **Modo Práctica** si no hay juegos hoy), **Tabla** (con toggle *Temporada* / *Semanal*) e **Historial**.
- Bloque destacado **Reto Leones** (Alta/Baja + Jonrón Leones) cuando Leones juega ese día.
- Tarjetas de juegos LVBP con botones de 1 clic mostrando probabilidad y puntos potenciales (`+15 pts`, `+17 pts`), contador hasta el cierre y barra de **Consenso de la Cueva** visible tras votar o cerrar.
- En **Modo Práctica** (días libres / off-season): banner claro *"Práctica — sin puntos oficiales"*, permite elegir y revelar aciertos contra la última jornada real jugada.
- Barra inferior sticky en móvil con **"Guardar Pronósticos"** y **"Compartir HD"**.

- [ ] **Step 3: Implementar `src/components/dashboard/quiniela-home-card.tsx` e integrar en `src/app/page.tsx` y `src/components/layout/nav-data.ts`**

- Tarjeta compacta en Home con los 3 estados definidos en Spec §5.3 (día de juego sin votar / ya votó / día libre con líder actual).
- Agregar **La Quiniela** (`/quiniela`, icono `Trophy` o `Flame` de `lucide-react`) en `nav-data.ts`.

- [ ] **Step 4: Ejecutar suite completa de verificación en rama `pruebas`**

Run:
```powershell
npx tsx src/lib/__tests__/quiniela-engine.test.ts; npx tsx src/lib/__tests__/quiniela-session.test.ts; npx tsx src/lib/__tests__/quiniela-settlement.test.ts; npm run lint; npm run build
```
Expected: Todos los tests unitarios PASS, `npm run lint` sin errores y `npm run build` exitoso.

- [ ] **Step 5: Commit final en rama `pruebas`**

```bash
git add src/app/quiniela/ src/components/quiniela/ src/components/dashboard/quiniela-home-card.tsx src/components/layout/nav-data.ts src/app/page.tsx specs/055-quiniela-caraquista/
git commit -m "feat(quiniela): lanzar La Quiniela Caraquista en /quiniela y acceso en Home"
```
