import { getTeam } from "@/lib/constants";
import { loadDailyProjectionCard } from "@/lib/probabilidades-service";
import {
  LEONES_TEAM_ID,
  RETO_LEONES_POINTS,
  calculateWinnerPoints,
  deduplicatePickInputs,
  isGameFinalStatus,
  isGameLockedForPicks,
  normalizeTotalLine,
  resolveCaraquistaRank,
  selectRetoLeonesGameId,
  validateAlias,
} from "@/lib/quiniela-engine";
import { generateDeviceToken, hashDeviceToken } from "@/lib/quiniela-session";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { getVenezuelanToday } from "@/lib/utils";
import type {
  QuinielaConsensus,
  QuinielaGameLine,
  QuinielaHistoryDay,
  QuinielaHistoryPickItem,
  QuinielaLeaderboardEntry,
  QuinielaLeaderboardResponse,
  QuinielaPickStatus,
  QuinielaPickType,
  QuinielaProfileSummary,
  QuinielaRetoLeones,
  QuinielaSlateGame,
  QuinielaSlateResponse,
  QuinielaTeamSummary,
  QuinielaUserPick,
  SavePickInput,
} from "@/types/quiniela";

interface DbGameRow {
  id: number;
  game_date: string;
  game_datetime?: string | null;
  season: number;
  status?: string | null;
  home_team_id: number;
  away_team_id: number;
  home_score?: number | null;
  away_score?: number | null;
  venue?: string | null;
}

interface DbLineRow {
  game_id: number;
  season: number;
  game_date: string;
  home_win_prob: number;
  away_win_prob: number;
  leones_total_line: number | null;
  locked_at: string;
}

interface DbPickRow {
  game_id: number;
  game_date: string;
  pick_type: QuinielaPickType;
  selection: string;
  locked_prob: number | null;
  locked_line: number | null;
  status: QuinielaPickStatus;
  points_awarded: number;
}

function getWriteDb() {
  if (!supabaseAdmin) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY no está configurada para operaciones de Quiniela."
    );
  }
  return supabaseAdmin;
}

function getReadDb() {
  const client = supabaseAdmin ?? supabase;
  if (!client) {
    throw new Error("Cliente Supabase no inicializado.");
  }
  return client;
}

function toTeamSummary(teamId: number): QuinielaTeamSummary {
  const t = getTeam(teamId);
  const shortName = t.name.split(" ")[0] || t.abbreviation;
  return {
    id: teamId,
    name: t.name,
    shortName,
    abbr: t.abbreviation,
    logo: t.logoUrl,
    color: t.primaryColor,
  };
}

export async function getProfileByToken(
  token: string | null,
  season: number
): Promise<QuinielaProfileSummary | null> {
  if (!token) return null;
  const db = getReadDb();
  const tokenHash = hashDeviceToken(token);

  const { data: profile, error } = await db
    .from("quiniela_profiles")
    .select("id, alias")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error || !profile) return null;

  const { data: stats } = await db
    .from("quiniela_season_stats")
    .select("total_points, current_streak, best_streak, correct_picks, total_picks")
    .eq("profile_id", profile.id)
    .eq("season", season)
    .maybeSingle();

  const totalPoints = stats?.total_points ?? 0;
  const { count: higherCount } = await db
    .from("quiniela_season_stats")
    .select("profile_id", { count: "exact", head: true })
    .eq("season", season)
    .gt("total_points", totalPoints);

  return {
    id: profile.id,
    alias: profile.alias,
    season,
    totalPoints,
    currentStreak: stats?.current_streak ?? 0,
    bestStreak: stats?.best_streak ?? 0,
    correctPicks: stats?.correct_picks ?? 0,
    totalPicks: stats?.total_picks ?? 0,
    rank: resolveCaraquistaRank(totalPoints),
    position: stats ? (higherCount ?? 0) + 1 : null,
  };
}

export async function createProfileWithAlias(
  rawAlias: string,
  season: number
): Promise<
  | { ok: true; profile: QuinielaProfileSummary; token: string }
  | { ok: false; status: number; error: string }
> {
  const check = validateAlias(rawAlias);
  if (!check.valid) {
    return { ok: false, status: 400, error: check.error };
  }

  const db = getWriteDb();
  const token = generateDeviceToken();
  const tokenHash = hashDeviceToken(token);

  const { data: inserted, error } = await db
    .from("quiniela_profiles")
    .insert({
      alias: check.normalized,
      token_hash: tokenHash,
    })
    .select("id, alias")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        status: 409,
        error: "Ese alias ya está en uso. Prueba con otro.",
      };
    }
    return {
      ok: false,
      status: 500,
      error: "No se pudo crear tu perfil en este momento.",
    };
  }

  await db.from("quiniela_season_stats").upsert(
    {
      profile_id: inserted.id,
      season,
      total_points: 0,
      current_streak: 0,
      best_streak: 0,
      correct_picks: 0,
      total_picks: 0,
    },
    { onConflict: "profile_id,season", ignoreDuplicates: true }
  );

  return {
    ok: true,
    token,
    profile: {
      id: inserted.id,
      alias: inserted.alias,
      season,
      totalPoints: 0,
      currentStreak: 0,
      bestStreak: 0,
      correctPicks: 0,
      totalPicks: 0,
      rank: resolveCaraquistaRank(0),
      position: null,
    },
  };
}

export async function getOrFreezeDailyLines(
  season: number,
  gameDate: string,
  games: DbGameRow[]
): Promise<Map<number, QuinielaGameLine>> {
  const result = new Map<number, QuinielaGameLine>();
  if (games.length === 0) return result;

  const db = getReadDb();
  const gameIds = games.map((g) => g.id);
  const { data: existingRows } = await db
    .from("quiniela_game_lines")
    .select("*")
    .in("game_id", gameIds);

  for (const row of (existingRows ?? []) as DbLineRow[]) {
    result.set(Number(row.game_id), {
      gameId: Number(row.game_id),
      season: row.season,
      gameDate: row.game_date,
      homeWinProb: Number(row.home_win_prob),
      awayWinProb: Number(row.away_win_prob),
      leonesTotalLine:
        row.leones_total_line != null ? Number(row.leones_total_line) : null,
      lockedAt: row.locked_at,
    });
  }

  const missingGames = games.filter((g) => !result.has(g.id));
  if (missingGames.length === 0) return result;

  let projections: Array<{
    homeTeamId: number;
    awayTeamId: number;
    homeWinProb: number;
    awayWinProb: number;
    totalLine: number;
  }> = [];

  try {
    const loaded = await loadDailyProjectionCard(gameDate, undefined, season);
    projections = (loaded.card.projections ?? []).map((p) => ({
      homeTeamId: p.homeTeamId,
      awayTeamId: p.awayTeamId,
      homeWinProb: p.model?.homeWinProb ?? 0.5,
      awayWinProb: p.model?.awayWinProb ?? 0.5,
      totalLine: normalizeTotalLine(
        p.model?.recommendedTotal ?? p.model?.totalExpectedRuns
      ),
    }));
  } catch {
    projections = [];
  }

  const retoGameId = selectRetoLeonesGameId(
    games.map((g) => ({
      id: g.id,
      homeTeamId: g.home_team_id,
      awayTeamId: g.away_team_id,
      gameDatetime: g.game_datetime,
    }))
  );

  const toInsert: Array<{
    game_id: number;
    season: number;
    game_date: string;
    home_win_prob: number;
    away_win_prob: number;
    leones_total_line: number | null;
  }> = [];

  const nowIso = new Date().toISOString();
  for (const g of missingGames) {
    const matched = projections.find(
      (p) => p.homeTeamId === g.home_team_id && p.awayTeamId === g.away_team_id
    );
    const homeProb = Number(
      Math.min(0.95, Math.max(0.05, matched?.homeWinProb ?? 0.5)).toFixed(3)
    );
    const awayProb = Number(
      Math.min(0.95, Math.max(0.05, matched?.awayWinProb ?? 1 - homeProb)).toFixed(3)
    );
    const totalLine =
      g.id === retoGameId ? normalizeTotalLine(matched?.totalLine ?? 9.5) : null;

    toInsert.push({
      game_id: g.id,
      season,
      game_date: gameDate,
      home_win_prob: homeProb,
      away_win_prob: awayProb,
      leones_total_line: totalLine,
    });

    result.set(g.id, {
      gameId: g.id,
      season,
      gameDate,
      homeWinProb: homeProb,
      awayWinProb: awayProb,
      leonesTotalLine: totalLine,
      lockedAt: nowIso,
    });
  }

  if (supabaseAdmin && toInsert.length > 0) {
    await supabaseAdmin
      .from("quiniela_game_lines")
      .upsert(toInsert, { onConflict: "game_id", ignoreDuplicates: true });
  }

  return result;
}

export async function getQuinielaSlate(
  season: number,
  profile: QuinielaProfileSummary | null,
  targetDate?: string
): Promise<QuinielaSlateResponse> {
  const db = getReadDb();
  const todayVet = targetDate || getVenezuelanToday().dateString;

  const { data: todayGamesRaw } = await db
    .from("games")
    .select(
      "id, game_date, game_datetime, season, status, home_team_id, away_team_id, home_score, away_score, venue"
    )
    .eq("season", season)
    .eq("game_date", todayVet)
    .order("game_datetime", { ascending: true });

  let mode: "live" | "practice" = "live";
  let effectiveDate = todayVet;
  let games = (todayGamesRaw ?? []) as DbGameRow[];

  if (games.length === 0) {
    mode = "practice";
    const { data: latestGameRow } = await db
      .from("games")
      .select("game_date")
      .eq("season", season)
      .ilike("status", "final%")
      .order("game_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latestGameRow?.game_date) {
      effectiveDate = latestGameRow.game_date;
      const { data: histGames } = await db
        .from("games")
        .select(
          "id, game_date, game_datetime, season, status, home_team_id, away_team_id, home_score, away_score, venue"
        )
        .eq("season", season)
        .eq("game_date", effectiveDate)
        .order("game_datetime", { ascending: true });
      games = (histGames ?? []) as DbGameRow[];
    }
  }

  const linesMap = await getOrFreezeDailyLines(season, effectiveDate, games);
  const gameIds = games.map((g) => g.id);

  // Picks del usuario para esta jornada (solo en modo live)
  const userPicksMap = new Map<string, QuinielaUserPick>();
  if (mode === "live" && profile && gameIds.length > 0) {
    const { data: userPicks } = await db
      .from("quiniela_picks")
      .select(
        "game_id, game_date, pick_type, selection, locked_prob, locked_line, status, points_awarded"
      )
      .eq("profile_id", profile.id)
      .in("game_id", gameIds);

    for (const row of (userPicks ?? []) as DbPickRow[]) {
      userPicksMap.set(`${row.game_id}:${row.pick_type}`, {
        gameId: Number(row.game_id),
        pickType: row.pick_type,
        selection: row.selection,
        lockedProb: row.locked_prob != null ? Number(row.locked_prob) : null,
        lockedLine: row.locked_line != null ? Number(row.locked_line) : null,
        status: row.status,
        pointsAwarded: row.points_awarded ?? 0,
      });
    }
  }

  // Consenso comunitario por juego (picks de ganador)
  const consensusMap = new Map<number, QuinielaConsensus>();
  if (mode === "live" && gameIds.length > 0) {
    const { data: allWinnerPicks } = await db
      .from("quiniela_picks")
      .select("game_id, selection")
      .eq("pick_type", "winner")
      .in("game_id", gameIds);

    const tally = new Map<number, { home: number; away: number }>();
    for (const g of games) {
      tally.set(g.id, { home: 0, away: 0 });
    }
    for (const p of allWinnerPicks ?? []) {
      const g = games.find((row) => row.id === Number(p.game_id));
      if (!g) continue;
      const bucket = tally.get(g.id);
      if (!bucket) continue;
      if (String(p.selection) === String(g.home_team_id)) bucket.home += 1;
      else if (String(p.selection) === String(g.away_team_id)) bucket.away += 1;
    }

    for (const [gId, bucket] of tally.entries()) {
      const total = bucket.home + bucket.away;
      if (total > 0) {
        const homePct = Math.round((bucket.home / total) * 100);
        consensusMap.set(gId, {
          totalVotes: total,
          homePct,
          awayPct: 100 - homePct,
        });
      }
    }
  }

  const nowMs = Date.now();
  const slateGames: QuinielaSlateGame[] = games.map((g) => {
    const line = linesMap.get(g.id);
    const homeWinProb = line?.homeWinProb ?? 0.5;
    const awayWinProb = line?.awayWinProb ?? 0.5;
    const isFinal = isGameFinalStatus(g.status);
    const isLocked =
      mode === "practice"
        ? false
        : isGameLockedForPicks(
            { status: g.status, gameDatetime: g.game_datetime },
            nowMs
          );
    const userPick = userPicksMap.get(`${g.id}:winner`) ?? null;
    const showConsensus = mode === "live" && (isLocked || userPick !== null);

    return {
      gameId: g.id,
      gamePk: g.id,
      gameDate: g.game_date,
      gameDatetime: g.game_datetime ?? null,
      status: g.status ?? "Scheduled",
      isLocked,
      isFinal,
      homeTeam: toTeamSummary(g.home_team_id),
      awayTeam: toTeamSummary(g.away_team_id),
      homeScore: g.home_score ?? null,
      awayScore: g.away_score ?? null,
      homeWinProb,
      awayWinProb,
      homePotentialPoints: calculateWinnerPoints(homeWinProb),
      awayPotentialPoints: calculateWinnerPoints(awayWinProb),
      venue: g.venue ?? null,
      consensus: showConsensus ? (consensusMap.get(g.id) ?? null) : null,
      userPick,
    };
  });

  // Reto Leones (Juego 1 si es doubleheader)
  const retoGameId = selectRetoLeonesGameId(
    games.map((g) => ({
      id: g.id,
      homeTeamId: g.home_team_id,
      awayTeamId: g.away_team_id,
      gameDatetime: g.game_datetime,
    }))
  );

  let retoLeones: QuinielaRetoLeones | null = null;
  if (retoGameId !== null) {
    const retoGame = games.find((g) => g.id === retoGameId);
    if (retoGame) {
      const line = linesMap.get(retoGame.id);
      const isLeonesHome = retoGame.home_team_id === LEONES_TEAM_ID;
      const opponentId = isLeonesHome
        ? retoGame.away_team_id
        : retoGame.home_team_id;
      const isFinal = isGameFinalStatus(retoGame.status);
      const isLocked =
        mode === "practice"
          ? false
          : isGameLockedForPicks(
              { status: retoGame.status, gameDatetime: retoGame.game_datetime },
              nowMs
            );

      let actualLeonesHr: boolean | null = null;
      if (isFinal) {
        const { data: hrRows } = await db
          .from("batting_stats")
          .select("hr")
          .eq("game_id", retoGame.id)
          .eq("team_id", LEONES_TEAM_ID);
        if (hrRows && hrRows.length > 0) {
          const totalHr = hrRows.reduce((acc, r) => acc + Number(r.hr ?? 0), 0);
          actualLeonesHr = totalHr > 0;
        }
      }

      retoLeones = {
        gameId: retoGame.id,
        gameDatetime: retoGame.game_datetime ?? null,
        isLocked,
        isFinal,
        opponent: toTeamSummary(opponentId),
        isLeonesHome,
        totalLine: line?.leonesTotalLine ?? 9.5,
        totalPointsReward: RETO_LEONES_POINTS,
        hrPointsReward: RETO_LEONES_POINTS,
        actualTotalRuns:
          isFinal && retoGame.home_score != null && retoGame.away_score != null
            ? Number(retoGame.home_score) + Number(retoGame.away_score)
            : null,
        actualLeonesHr,
        totalPick: userPicksMap.get(`${retoGame.id}:leones_total`) ?? null,
        hrPick: userPicksMap.get(`${retoGame.id}:leones_hr`) ?? null,
      };
    }
  }

  // Líder actual y total de participantes
  const { data: topRow, count: totalParticipants } = await db
    .from("quiniela_season_stats")
    .select("profile_id, total_points", { count: "exact" })
    .eq("season", season)
    .order("total_points", { ascending: false })
    .limit(1)
    .maybeSingle();

  let topLeader: QuinielaSlateResponse["topLeader"] = null;
  if (topRow) {
    const { data: leaderProfile } = await db
      .from("quiniela_profiles")
      .select("alias")
      .eq("id", topRow.profile_id)
      .maybeSingle();
    if (leaderProfile) {
      topLeader = {
        alias: leaderProfile.alias,
        totalPoints: topRow.total_points ?? 0,
        rankLabel: resolveCaraquistaRank(topRow.total_points ?? 0).label,
      };
    }
  }

  return {
    season,
    gameDate: effectiveDate,
    mode,
    modeLabel:
      mode === "live"
        ? "Jornada Oficial LVBP"
        : "Modo Práctica — Última Jornada Jugada (sin puntos oficiales)",
    profile,
    games: slateGames,
    retoLeones,
    topLeader,
    totalParticipants: totalParticipants ?? 0,
  };
}

export async function saveUserPicks(
  profileId: string,
  season: number,
  picks: SavePickInput[]
): Promise<{ savedCount: number; rejectedGameIds: number[] }> {
  if (!Array.isArray(picks) || picks.length === 0) {
    return { savedCount: 0, rejectedGameIds: [] };
  }

  const dedupedPicks = deduplicatePickInputs(picks);
  const db = getWriteDb();
  const uniqueGameIds = Array.from(
    new Set(dedupedPicks.map((p) => Number(p.gameId)))
  );

  const { data: gamesRaw } = await db
    .from("games")
    .select(
      "id, game_date, game_datetime, season, status, home_team_id, away_team_id"
    )
    .eq("season", season)
    .in("id", uniqueGameIds);

  const games = (gamesRaw ?? []) as DbGameRow[];
  const gamesById = new Map<number, DbGameRow>(games.map((g) => [g.id, g]));

  // Determinar qué juego es Reto Leones por fecha
  const dates = Array.from(new Set(games.map((g) => g.game_date)));
  const retoGameByDate = new Map<string, number | null>();
  const linesByGame = new Map<number, QuinielaGameLine>();

  for (const d of dates) {
    const { data: dateGamesRaw } = await db
      .from("games")
      .select(
        "id, game_date, game_datetime, season, status, home_team_id, away_team_id"
      )
      .eq("season", season)
      .eq("game_date", d);
    const dateGames = (dateGamesRaw ?? []) as DbGameRow[];
    retoGameByDate.set(
      d,
      selectRetoLeonesGameId(
        dateGames.map((g) => ({
          id: g.id,
          homeTeamId: g.home_team_id,
          awayTeamId: g.away_team_id,
          gameDatetime: g.game_datetime,
        }))
      )
    );
    const frozen = await getOrFreezeDailyLines(season, d, dateGames);
    for (const [k, v] of frozen.entries()) {
      linesByGame.set(k, v);
    }
  }

  const nowMs = Date.now();
  const rejected = new Set<number>();
  const rowsToUpsert: Array<{
    profile_id: string;
    season: number;
    game_date: string;
    game_id: number;
    pick_type: QuinielaPickType;
    selection: string;
    locked_prob: number | null;
    locked_line: number | null;
    status: "pending";
    updated_at: string;
  }> = [];

  const nowIso = new Date().toISOString();
  for (const pick of dedupedPicks) {
    const gameId = Number(pick.gameId);
    const game = gamesById.get(gameId);
    if (!game) {
      rejected.add(gameId);
      continue;
    }

    if (
      isGameLockedForPicks(
        { status: game.status, gameDatetime: game.game_datetime },
        nowMs
      )
    ) {
      rejected.add(gameId);
      continue;
    }

    const line = linesByGame.get(gameId);
    if (pick.pickType === "winner") {
      const sel = String(pick.selection);
      if (sel !== String(game.home_team_id) && sel !== String(game.away_team_id)) {
        rejected.add(gameId);
        continue;
      }
      const lockedProb =
        sel === String(game.home_team_id)
          ? (line?.homeWinProb ?? 0.5)
          : (line?.awayWinProb ?? 0.5);
      rowsToUpsert.push({
        profile_id: profileId,
        season,
        game_date: game.game_date,
        game_id: gameId,
        pick_type: "winner",
        selection: sel,
        locked_prob: lockedProb,
        locked_line: null,
        status: "pending",
        updated_at: nowIso,
      });
    } else if (pick.pickType === "leones_total") {
      if (retoGameByDate.get(game.game_date) !== gameId) {
        rejected.add(gameId);
        continue;
      }
      if (pick.selection !== "over" && pick.selection !== "under") {
        rejected.add(gameId);
        continue;
      }
      rowsToUpsert.push({
        profile_id: profileId,
        season,
        game_date: game.game_date,
        game_id: gameId,
        pick_type: "leones_total",
        selection: pick.selection,
        locked_prob: null,
        locked_line: line?.leonesTotalLine ?? 9.5,
        status: "pending",
        updated_at: nowIso,
      });
    } else if (pick.pickType === "leones_hr") {
      if (retoGameByDate.get(game.game_date) !== gameId) {
        rejected.add(gameId);
        continue;
      }
      if (pick.selection !== "yes" && pick.selection !== "no") {
        rejected.add(gameId);
        continue;
      }
      rowsToUpsert.push({
        profile_id: profileId,
        season,
        game_date: game.game_date,
        game_id: gameId,
        pick_type: "leones_hr",
        selection: pick.selection,
        locked_prob: null,
        locked_line: null,
        status: "pending",
        updated_at: nowIso,
      });
    }
  }

  if (rowsToUpsert.length > 0) {
    const { error } = await db
      .from("quiniela_picks")
      .upsert(rowsToUpsert, { onConflict: "profile_id,game_id,pick_type" });
    if (error) {
      throw new Error(`Error al guardar pronósticos: ${error.message}`);
    }
  }

  return {
    savedCount: rowsToUpsert.length,
    rejectedGameIds: Array.from(rejected),
  };
}

export async function getQuinielaLeaderboard(
  season: number,
  scope: "season" | "weekly",
  currentProfileId: string | null
): Promise<QuinielaLeaderboardResponse> {
  const db = getReadDb();

  if (scope === "season") {
    const { data: statsRows, count } = await db
      .from("quiniela_season_stats")
      .select(
        "profile_id, total_points, current_streak, best_streak, correct_picks, total_picks",
        { count: "exact" }
      )
      .eq("season", season)
      .order("total_points", { ascending: false })
      .order("correct_picks", { ascending: false })
      .limit(50);

    const rows = statsRows ?? [];
    const profileIds = rows.map((r) => r.profile_id);
    const aliasMap = new Map<string, string>();
    if (profileIds.length > 0) {
      const { data: profiles } = await db
        .from("quiniela_profiles")
        .select("id, alias")
        .in("id", profileIds);
      for (const p of profiles ?? []) {
        aliasMap.set(p.id, p.alias);
      }
    }

    const entries: QuinielaLeaderboardEntry[] = rows.map((r, idx) => {
      const totalPicks = r.total_picks ?? 0;
      const correctPicks = r.correct_picks ?? 0;
      return {
        position: idx + 1,
        profileId: r.profile_id,
        alias: aliasMap.get(r.profile_id) ?? "Caraquista",
        points: r.total_points ?? 0,
        currentStreak: r.current_streak ?? 0,
        bestStreak: r.best_streak ?? 0,
        correctPicks,
        totalPicks,
        accuracyPct:
          totalPicks > 0 ? Math.round((correctPicks / totalPicks) * 100) : 0,
        rank: resolveCaraquistaRank(r.total_points ?? 0),
        isCurrentUser: currentProfileId === r.profile_id,
      };
    });

    const currentUserEntry =
      entries.find((e) => e.isCurrentUser) ?? null;

    return {
      season,
      scope,
      entries,
      currentUserEntry,
      totalParticipants: count ?? entries.length,
    };
  }

  // Semanal (últimos 7 días desde la fecha venezolana actual)
  const today = new Date(`${getVenezuelanToday().dateString}T12:00:00Z`);
  today.setUTCDate(today.getUTCDate() - 6);
  const cutoffDate = today.toISOString().slice(0, 10);

  const { data: dailyRows } = await db
    .from("quiniela_daily_scores")
    .select(
      "profile_id, points, winners_correct, winners_total, leones_props_correct, leones_props_total"
    )
    .eq("season", season)
    .gte("game_date", cutoffDate);

  const agg = new Map<
    string,
    { points: number; correct: number; total: number }
  >();
  for (const row of dailyRows ?? []) {
    const cur = agg.get(row.profile_id) ?? { points: 0, correct: 0, total: 0 };
    cur.points += row.points ?? 0;
    cur.correct += (row.winners_correct ?? 0) + (row.leones_props_correct ?? 0);
    cur.total += (row.winners_total ?? 0) + (row.leones_props_total ?? 0);
    agg.set(row.profile_id, cur);
  }

  const sorted = Array.from(agg.entries())
    .sort((a, b) => b[1].points - a[1].points || b[1].correct - a[1].correct)
    .slice(0, 50);

  const profileIds = sorted.map(([id]) => id);
  const aliasMap = new Map<string, string>();
  const seasonStatsMap = new Map<
    string,
    { totalPoints: number; currentStreak: number; bestStreak: number }
  >();

  if (profileIds.length > 0) {
    const [{ data: profiles }, { data: seasonStats }] = await Promise.all([
      db.from("quiniela_profiles").select("id, alias").in("id", profileIds),
      db
        .from("quiniela_season_stats")
        .select("profile_id, total_points, current_streak, best_streak")
        .eq("season", season)
        .in("profile_id", profileIds),
    ]);
    for (const p of profiles ?? []) aliasMap.set(p.id, p.alias);
    for (const s of seasonStats ?? []) {
      seasonStatsMap.set(s.profile_id, {
        totalPoints: s.total_points ?? 0,
        currentStreak: s.current_streak ?? 0,
        bestStreak: s.best_streak ?? 0,
      });
    }
  }

  const entries: QuinielaLeaderboardEntry[] = sorted.map(([id, st], idx) => {
    const seasonInfo = seasonStatsMap.get(id);
    return {
      position: idx + 1,
      profileId: id,
      alias: aliasMap.get(id) ?? "Caraquista",
      points: st.points,
      currentStreak: seasonInfo?.currentStreak ?? 0,
      bestStreak: seasonInfo?.bestStreak ?? 0,
      correctPicks: st.correct,
      totalPicks: st.total,
      accuracyPct: st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0,
      rank: resolveCaraquistaRank(seasonInfo?.totalPoints ?? st.points),
      isCurrentUser: currentProfileId === id,
    };
  });

  return {
    season,
    scope,
    entries,
    currentUserEntry: entries.find((e) => e.isCurrentUser) ?? null,
    totalParticipants: agg.size,
  };
}

export async function getQuinielaHistory(
  season: number,
  profileId: string
): Promise<QuinielaHistoryDay[]> {
  const db = getReadDb();
  const [{ data: dailyRows }, { data: pickRows }] = await Promise.all([
    db
      .from("quiniela_daily_scores")
      .select("*")
      .eq("profile_id", profileId)
      .eq("season", season)
      .order("game_date", { ascending: false })
      .limit(20),
    db
      .from("quiniela_picks")
      .select("*")
      .eq("profile_id", profileId)
      .eq("season", season)
      .order("game_date", { ascending: false })
      .limit(120),
  ]);

  const picks = (pickRows ?? []) as DbPickRow[];
  const gameIds = Array.from(new Set(picks.map((p) => Number(p.game_id))));
  const gameMap = new Map<number, { home_team_id: number; away_team_id: number }>();

  if (gameIds.length > 0) {
    const { data: gRows } = await db
      .from("games")
      .select("id, home_team_id, away_team_id")
      .in("id", gameIds);
    for (const g of gRows ?? []) {
      gameMap.set(Number(g.id), {
        home_team_id: g.home_team_id,
        away_team_id: g.away_team_id,
      });
    }
  }

  const picksByDate = new Map<string, QuinielaHistoryPickItem[]>();
  for (const p of picks) {
    const g = gameMap.get(Number(p.game_id));
    const matchupLabel = g
      ? `${getTeam(g.away_team_id).abbreviation} @ ${getTeam(g.home_team_id).abbreviation}`
      : `Juego #${p.game_id}`;
    let selectionLabel = p.selection;
    if (p.pick_type === "winner") {
      const team = getTeam(Number(p.selection));
      selectionLabel = team.name.split(" ")[0] || team.abbreviation;
    } else if (p.pick_type === "leones_total") {
      selectionLabel =
        p.selection === "over"
          ? `Alta ${p.locked_line ?? 9.5}`
          : `Baja ${p.locked_line ?? 9.5}`;
    } else if (p.pick_type === "leones_hr") {
      selectionLabel = p.selection === "yes" ? "Jonrón Leones: Sí" : "Jonrón Leones: No";
    }

    const list = picksByDate.get(p.game_date) ?? [];
    list.push({
      gameId: Number(p.game_id),
      pickType: p.pick_type,
      selection: p.selection,
      selectionLabel,
      matchupLabel,
      status: p.status,
      pointsAwarded: p.points_awarded ?? 0,
    });
    picksByDate.set(p.game_date, list);
  }

  const dailyByDate = new Map(
    (dailyRows ?? []).map((d) => [String(d.game_date), d])
  );
  const allDates = Array.from(
    new Set([...dailyByDate.keys(), ...picksByDate.keys()])
  ).sort((a, b) => b.localeCompare(a));

  return allDates.slice(0, 20).map((dateStr) => {
    const d = dailyByDate.get(dateStr);
    return {
      gameDate: dateStr,
      points: d?.points ?? 0,
      perfectDayBonus: d?.perfect_day_bonus ?? 0,
      winnersCorrect: d?.winners_correct ?? 0,
      winnersTotal: d?.winners_total ?? 0,
      scheduledValidGames: d?.scheduled_valid_games ?? 0,
      leonesPropsCorrect: d?.leones_props_correct ?? 0,
      picks: picksByDate.get(dateStr) ?? [],
    };
  });
}
