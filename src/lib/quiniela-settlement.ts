import {
  LEONES_TEAM_ID,
  PERFECT_DAY_BONUS,
  computeDailyBonusAndStreak,
  evaluateLeonesHrPick,
  evaluateLeonesTotalPick,
  evaluateWinnerPick,
  isGameFinalStatus,
} from "@/lib/quiniela-engine";
import { supabaseAdmin } from "@/lib/supabase";
import type { QuinielaPickStatus, QuinielaPickType } from "@/types/quiniela";

const SETTLE_COOLDOWN_MS = 60_000;
const lastCheckBySeason = new Map<number, number>();

export interface SettlementPickInput {
  id: string;
  profileId: string;
  gameId: number;
  gameDate: string;
  pickType: QuinielaPickType;
  selection: string;
  lockedProb: number | null;
  lockedLine: number | null;
  status: QuinielaPickStatus;
}

export interface SettlementGameInput {
  id: number;
  gamePk?: number | null;
  gameDate: string;
  status: string | null;
  homeTeamId: number;
  awayTeamId: number;
  homeScore: number | null;
  awayScore: number | null;
}

export interface SettlementPickUpdate {
  id: string;
  profileId: string;
  gameDate: string;
  status: QuinielaPickStatus;
  pointsAwarded: number;
}

/**
 * Un juego no finalizado (Postponed/Suspended/etc.) pasa a `void`
 * si excede las 10:00 AM VET (14:00Z) del día siguiente a `gameDate`.
 */
export function shouldVoidUnfinishedGame(
  gameDate: string,
  status: string | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (isGameFinalStatus(status)) return false;
  const dateMs = Date.parse(`${gameDate}T14:00:00.000Z`);
  if (!Number.isFinite(dateMs)) return false;
  const nextDay10AmVetMs = dateMs + 24 * 60 * 60 * 1000;
  return nowMs >= nextDay10AmVetMs;
}

export function settlePicksBatchInMemory(
  picks: SettlementPickInput[],
  gamesById: Map<number, SettlementGameInput>,
  leonesHrByGameId: Map<number, number>,
  nowMs: number = Date.now()
): SettlementPickUpdate[] {
  const updates: SettlementPickUpdate[] = [];

  for (const pick of picks) {
    if (pick.status !== "pending") continue;
    const game = gamesById.get(pick.gameId);
    if (!game) continue;

    if (shouldVoidUnfinishedGame(game.gameDate, game.status, nowMs)) {
      updates.push({
        id: pick.id,
        profileId: pick.profileId,
        gameDate: pick.gameDate,
        status: "void",
        pointsAwarded: 0,
      });
      continue;
    }

    if (!isGameFinalStatus(game.status)) continue;
    if (game.homeScore == null || game.awayScore == null) continue;

    if (pick.pickType === "winner") {
      const res = evaluateWinnerPick(
        pick.selection,
        game.homeTeamId,
        game.awayTeamId,
        game.homeScore,
        game.awayScore,
        pick.lockedProb ?? 0.5
      );
      updates.push({
        id: pick.id,
        profileId: pick.profileId,
        gameDate: pick.gameDate,
        status: res.status,
        pointsAwarded: res.points,
      });
    } else if (pick.pickType === "leones_total") {
      const sel = pick.selection === "over" ? "over" : "under";
      const totalRuns = game.homeScore + game.awayScore;
      const res = evaluateLeonesTotalPick(sel, totalRuns, pick.lockedLine ?? 9.5);
      updates.push({
        id: pick.id,
        profileId: pick.profileId,
        gameDate: pick.gameDate,
        status: res.status,
        pointsAwarded: res.points,
      });
    } else if (pick.pickType === "leones_hr") {
      if (!leonesHrByGameId.has(pick.gameId)) {
        // Ni batting_stats ni MLB Stats API tienen el boxscore listo: mantener pending
        continue;
      }
      const sel = pick.selection === "yes" ? "yes" : "no";
      const res = evaluateLeonesHrPick(sel, leonesHrByGameId.get(pick.gameId) ?? 0);
      updates.push({
        id: pick.id,
        profileId: pick.profileId,
        gameDate: pick.gameDate,
        status: res.status,
        pointsAwarded: res.points,
      });
    }
  }

  return updates;
}

async function fetchLeonesHrFromMlbBoxscore(
  gamePk: number,
  isLeonesHome: boolean
): Promise<number | null> {
  try {
    const res = await fetch(
      `https://statsapi.mlb.com/api/v1/game/${gamePk}/boxscore`,
      { signal: AbortSignal.timeout(5000), cache: "no-store" }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      teams?: {
        home?: { teamStats?: { batting?: { homeRuns?: number } } };
        away?: { teamStats?: { batting?: { homeRuns?: number } } };
      };
    };
    const side = isLeonesHome ? json.teams?.home : json.teams?.away;
    const hr = side?.teamStats?.batting?.homeRuns;
    return typeof hr === "number" && Number.isFinite(hr) ? hr : null;
  } catch {
    return null;
  }
}

export async function recomputeProfileDailyAndSeasonStats(
  profileId: string,
  season: number
): Promise<void> {
  if (!supabaseAdmin) return;
  const db = supabaseAdmin;

  const { data: allPicks } = await db
    .from("quiniela_picks")
    .select("game_id, game_date, pick_type, status, points_awarded")
    .eq("profile_id", profileId)
    .eq("season", season)
    .neq("status", "pending");

  const settled = allPicks ?? [];
  const dates = Array.from(new Set(settled.map((p) => String(p.game_date))));
  if (dates.length === 0) return;

  // Contar juegos válidos programados por fecha en `games`
  const { data: gamesOnDates } = await db
    .from("games")
    .select("id, game_date, status")
    .eq("season", season)
    .in("game_date", dates);

  const nowMs = Date.now();
  const validGamesByDate = new Map<string, number>();
  const unresolvedDates = new Set<string>();
  for (const g of gamesOnDates ?? []) {
    const d = String(g.game_date);
    if (isGameFinalStatus(g.status)) {
      validGamesByDate.set(d, (validGamesByDate.get(d) ?? 0) + 1);
    } else if (!shouldVoidUnfinishedGame(d, g.status, nowMs)) {
      unresolvedDates.add(d);
    }
  }

  const byDate = new Map<
    string,
    {
      rawPoints: number;
      winnersCorrect: number;
      winnersTotal: number;
      leonesPropsCorrect: number;
      leonesPropsTotal: number;
      totalNonVoid: number;
      totalWon: number;
    }
  >();

  for (const p of settled) {
    const d = String(p.game_date);
    const cur = byDate.get(d) ?? {
      rawPoints: 0,
      winnersCorrect: 0,
      winnersTotal: 0,
      leonesPropsCorrect: 0,
      leonesPropsTotal: 0,
      totalNonVoid: 0,
      totalWon: 0,
    };
    cur.rawPoints += Number(p.points_awarded ?? 0);
    if (p.status !== "void") {
      cur.totalNonVoid += 1;
      if (p.status === "won") cur.totalWon += 1;
      if (p.pick_type === "winner") {
        cur.winnersTotal += 1;
        if (p.status === "won") cur.winnersCorrect += 1;
      } else {
        cur.leonesPropsTotal += 1;
        if (p.status === "won") cur.leonesPropsCorrect += 1;
      }
    }
    byDate.set(d, cur);
  }

  const streakInputs = Array.from(byDate.entries()).map(([gameDate, stats]) => ({
    gameDate,
    winnersCorrect: stats.winnersCorrect,
    winnersTotal: stats.winnersTotal,
    scheduledValidGames: validGamesByDate.get(gameDate) ?? 0,
    hasUnresolvedGames: unresolvedDates.has(gameDate),
  }));

  const { currentStreak, bestStreak, perfectDayDates } =
    computeDailyBonusAndStreak(streakInputs);

  let seasonTotalPoints = 0;
  let seasonCorrectPicks = 0;
  let seasonTotalPicks = 0;

  const dailyRows = Array.from(byDate.entries()).map(([gameDate, stats]) => {
    const perfectBonus = perfectDayDates.has(gameDate) ? PERFECT_DAY_BONUS : 0;
    const totalDayPoints = stats.rawPoints + perfectBonus;
    seasonTotalPoints += totalDayPoints;
    seasonCorrectPicks += stats.totalWon;
    seasonTotalPicks += stats.totalNonVoid;

    return {
      profile_id: profileId,
      season,
      game_date: gameDate,
      points: totalDayPoints,
      perfect_day_bonus: perfectBonus,
      winners_correct: stats.winnersCorrect,
      winners_total: stats.winnersTotal,
      scheduled_valid_games: validGamesByDate.get(gameDate) ?? 0,
      leones_props_correct: stats.leonesPropsCorrect,
      leones_props_total: stats.leonesPropsTotal,
    };
  });

  if (dailyRows.length > 0) {
    await db
      .from("quiniela_daily_scores")
      .upsert(dailyRows, { onConflict: "profile_id,season,game_date" });
  }

  await db.from("quiniela_season_stats").upsert(
    {
      profile_id: profileId,
      season,
      total_points: seasonTotalPoints,
      current_streak: currentStreak,
      best_streak: bestStreak,
      correct_picks: seasonCorrectPicks,
      total_picks: seasonTotalPicks,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "profile_id,season" }
  );
}

export async function settlePendingQuinielaPicksIfNeeded(
  season: number,
  options?: { force?: boolean }
): Promise<{ settledPicks: number; affectedProfiles: number }> {
  if (!supabaseAdmin) return { settledPicks: 0, affectedProfiles: 0 };

  const nowMs = Date.now();
  const lastCheck = lastCheckBySeason.get(season) ?? 0;
  if (!options?.force && nowMs - lastCheck < SETTLE_COOLDOWN_MS) {
    return { settledPicks: 0, affectedProfiles: 0 };
  }
  lastCheckBySeason.set(season, nowMs);

  const db = supabaseAdmin;
  const { data: pendingRaw } = await db
    .from("quiniela_picks")
    .select(
      "id, profile_id, game_id, game_date, pick_type, selection, locked_prob, locked_line, status"
    )
    .eq("season", season)
    .eq("status", "pending")
    .order("game_date", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(500);

  if (!pendingRaw || pendingRaw.length === 0) {
    return { settledPicks: 0, affectedProfiles: 0 };
  }

  // Si hay más de 500 pendientes, no bloquear la siguiente consulta con cooldown
  if (pendingRaw.length === 500) {
    lastCheckBySeason.delete(season);
  }

  const pendingPicks: SettlementPickInput[] = pendingRaw.map((r) => ({
    id: r.id,
    profileId: r.profile_id,
    gameId: Number(r.game_id),
    gameDate: String(r.game_date),
    pickType: r.pick_type as QuinielaPickType,
    selection: String(r.selection),
    lockedProb: r.locked_prob != null ? Number(r.locked_prob) : null,
    lockedLine: r.locked_line != null ? Number(r.locked_line) : null,
    status: r.status as QuinielaPickStatus,
  }));

  const gameIds = Array.from(new Set(pendingPicks.map((p) => p.gameId)));
  const { data: gamesRaw } = await db
    .from("games")
    .select(
      "id, game_date, status, home_team_id, away_team_id, home_score, away_score"
    )
    .in("id", gameIds);

  const gamesById = new Map<number, SettlementGameInput>();
  for (const g of gamesRaw ?? []) {
    gamesById.set(Number(g.id), {
      id: Number(g.id),
      gamePk: Number(g.id),
      gameDate: String(g.game_date),
      status: g.status ?? null,
      homeTeamId: g.home_team_id,
      awayTeamId: g.away_team_id,
      homeScore: g.home_score ?? null,
      awayScore: g.away_score ?? null,
    });
  }

  // Resolver HR de Leones para picks `leones_hr` cuyos juegos ya son Final
  const hrGameIds = Array.from(
    new Set(
      pendingPicks
        .filter((p) => p.pickType === "leones_hr")
        .map((p) => p.gameId)
        .filter((id) => isGameFinalStatus(gamesById.get(id)?.status))
    )
  );

  const leonesHrByGameId = new Map<number, number>();
  if (hrGameIds.length > 0) {
    const { data: hrRows } = await db
      .from("batting_stats")
      .select("game_id, hr")
      .eq("team_id", LEONES_TEAM_ID)
      .in("game_id", hrGameIds);

    const grouped = new Map<number, { count: number; rows: number }>();
    for (const r of hrRows ?? []) {
      const gId = Number(r.game_id);
      const cur = grouped.get(gId) ?? { count: 0, rows: 0 };
      cur.count += Number(r.hr ?? 0);
      cur.rows += 1;
      grouped.set(gId, cur);
    }

    for (const gId of hrGameIds) {
      const fromDb = grouped.get(gId);
      if (fromDb && fromDb.rows > 0) {
        leonesHrByGameId.set(gId, fromDb.count);
      } else {
        const g = gamesById.get(gId);
        if (g?.gamePk) {
          const fallbackHr = await fetchLeonesHrFromMlbBoxscore(
            g.gamePk,
            g.homeTeamId === LEONES_TEAM_ID
          );
          if (fallbackHr !== null) {
            leonesHrByGameId.set(gId, fallbackHr);
          }
        }
      }
    }
  }

  const updates = settlePicksBatchInMemory(
    pendingPicks,
    gamesById,
    leonesHrByGameId,
    nowMs
  );
  if (updates.length === 0) {
    return { settledPicks: 0, affectedProfiles: 0 };
  }

  const settledAt = new Date().toISOString();
  const affectedProfiles = new Set<string>();
  let settledCount = 0;

  // Actualización condicional `status = 'pending'` para idempotencia bajo concurrencia
  for (const u of updates) {
    const { data: updatedRows } = await db
      .from("quiniela_picks")
      .update({
        status: u.status,
        points_awarded: u.pointsAwarded,
        settled_at: settledAt,
        updated_at: settledAt,
      })
      .eq("id", u.id)
      .eq("status", "pending")
      .select("id");

    if (updatedRows && updatedRows.length > 0) {
      settledCount += 1;
      affectedProfiles.add(u.profileId);
    }
  }

  for (const profileId of affectedProfiles) {
    await recomputeProfileDailyAndSeasonStats(profileId, season);
  }

  return {
    settledPicks: settledCount,
    affectedProfiles: affectedProfiles.size,
  };
}
