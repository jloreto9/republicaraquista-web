import type {
  BatterPropProjection,
  BatterSeasonStats,
  DailyProjectionCard,
  DataSourceMeta,
  GameProjection,
  HitRate,
  LeaguePropAverages,
  ParkFactor,
  SimulatorBaselines,
  StarterSeasonStats,
  TeamPropBaseline,
} from "@/types/probabilidades";
import type { FullCalendarGame } from "@/types/calendar";
import { LVBP_TEAM_IDS, getTeam } from "@/lib/constants";
import {
  fetchAllSupabasePages,
  getStandings,
  supabase,
} from "@/lib/supabase";
import { getCanonicalRunParkFactorMap } from "@/lib/park-factors-service";
import { resolveCanonicalVenueId } from "@/lib/stadiums-service";
import {
  computeFIP,
  DEFAULT_LEAGUE_PITCHING_CONSTANTS,
  parseIpToOuts,
} from "@/lib/pitching-constants";
import {
  fetchScheduleEnrichment,
  matchScheduleEnrichment,
} from "@/lib/lvbp-probable-starters";
import {
  DEFAULT_LEAGUE_AVERAGES,
  DEFAULT_TEAM_BASELINES,
  DEFAULT_TEAM_HOME_STADIUM,
  extractTopProps,
  getDailyProjectionCard,
  LVBP_PARK_FACTORS,
  projectBatterProps,
  projectMatchup,
  projectStarterProps,
  resolveParkFactor,
  TEAM_TOTAL_LINES,
  TOTAL_LINES,
} from "@/lib/probabilidades-engine";

const LVBP_TEAM_SET = new Set<number>(LVBP_TEAM_IDS);
const SNAPSHOT_TTL_MS = 5 * 60 * 1000;

interface SupabaseGameLite {
  id: number;
  game_date?: string | null;
  season?: number | null;
  game_type?: string | null;
  status?: string | null;
  home_team_id?: number | null;
  away_team_id?: number | null;
  home_score?: number | null;
  away_score?: number | null;
}

interface SupabaseBattingLite {
  game_id: number;
  player_id: number;
  team_id: number;
  ab?: number | null;
  r?: number | null;
  h?: number | null;
  doubles?: number | null;
  triples?: number | null;
  hr?: number | null;
  rbi?: number | null;
  bb?: number | null;
  so?: number | null;
  hbp?: number | null;
  sf?: number | null;
  sh?: number | null;
  players?: { full_name?: string | null } | Array<{ full_name?: string | null }> | null;
}

interface SupabasePitchingLite {
  game_id: number;
  player_id: number;
  team_id: number;
  ip_string?: string | null;
  ip_decimal?: number | null;
  h?: number | null;
  r?: number | null;
  er?: number | null;
  bb?: number | null;
  so?: number | null;
  hr?: number | null;
  hbp?: number | null;
  players?: { full_name?: string | null } | Array<{ full_name?: string | null }> | null;
}

interface SeasonPropsSnapshot {
  season: number;
  mode: "supabase_live" | "fallback_baseline";
  gamesAnalyzed: number;
  parkFactorMap: Record<string, number>;
  parkFactorSource: "canonical" | "static";
  teams: Record<number, TeamPropBaseline>;
  league: LeaguePropAverages;
  battersById: Map<number, BatterSeasonStats>;
  recentLineupByTeam: Map<number, number[]>;
  startersById: Map<number, StarterSeasonStats>;
  startersByNormalizedName: Map<string, StarterSeasonStats[]>;
  expiresAt: number;
}

const snapshotCache = new Map<number, SeasonPropsSnapshot>();

function isFinalStatus(status?: string | null): boolean {
  const s = String(status || "").trim().toLowerCase();
  return s === "final" || s === "completed" || s === "game over" || s === "completed early";
}

function extractPlayerName(
  players?: { full_name?: string | null } | Array<{ full_name?: string | null }> | null
): string {
  if (!players) return "";
  if (Array.isArray(players)) return String(players[0]?.full_name || "").trim();
  return String(players.full_name || "").trim();
}

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function toHitRate(hits: number, games: number): HitRate {
  const g = Math.max(0, games);
  const h = Math.max(0, Math.min(g, hits));
  return {
    hits: h,
    games: g,
    pct: g > 0 ? Math.round((h / g) * 1000) / 1000 : 0,
  };
}

function resolveCanonicalFactorForStadium(
  stadiumName: string,
  homeTeamId: number,
  parkFactorMap: Record<string, number>
): number | undefined {
  const { venueId } = resolveCanonicalVenueId(stadiumName, homeTeamId);
  const value = parkFactorMap[venueId];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function buildParkFactorCatalog(parkFactorMap: Record<string, number>): Record<string, ParkFactor> {
  const catalog: Record<string, ParkFactor> = {};
  for (const [name, base] of Object.entries(LVBP_PARK_FACTORS)) {
    const teamIdEntry = Object.entries(DEFAULT_TEAM_HOME_STADIUM).find(([, s]) => s === name);
    const fallbackTeamId = teamIdEntry ? Number(teamIdEntry[0]) : undefined;
    const { venueId } = resolveCanonicalVenueId(name, fallbackTeamId);
    const canonical = parkFactorMap[venueId];
    catalog[name] =
      typeof canonical === "number" && Number.isFinite(canonical)
        ? { ...base, runFactor: Math.round(canonical * 1000) / 1000 }
        : base;
  }
  return catalog;
}

function buildFallbackSnapshot(season: number): SeasonPropsSnapshot {
  return {
    season,
    mode: "fallback_baseline",
    gamesAnalyzed: 0,
    parkFactorMap: {},
    parkFactorSource: "static",
    teams: { ...DEFAULT_TEAM_BASELINES },
    league: { ...DEFAULT_LEAGUE_AVERAGES },
    battersById: new Map(),
    recentLineupByTeam: new Map(),
    startersById: new Map(),
    startersByNormalizedName: new Map(),
    expiresAt: Date.now() + 60 * 1000,
  };
}

async function fetchInChunks<T>(
  gameIds: number[],
  table: "batting_stats" | "pitching_stats",
  selectColumns: string
): Promise<T[]> {
  const CHUNK_SIZE = 35;
  const chunks: number[][] = [];
  for (let i = 0; i < gameIds.length; i += CHUNK_SIZE) {
    chunks.push(gameIds.slice(i, i + CHUNK_SIZE));
  }

  const results = await Promise.all(
    chunks.map(async (chunkIds) => {
      try {
        const { data, error } = await fetchAllSupabasePages<T>(() =>
          supabase!
            .from(table)
            .select(selectColumns, { count: "exact" })
            .in("game_id", chunkIds)
        );
        if (error || !Array.isArray(data)) return [];
        return data;
      } catch {
        return [];
      }
    })
  );

  return results.flat();
}

async function loadSeasonPropsSnapshot(season: number): Promise<SeasonPropsSnapshot> {
  const now = Date.now();
  const cached = snapshotCache.get(season);
  if (cached && cached.expiresAt > now) {
    return cached;
  }

  if (!supabase) {
    return buildFallbackSnapshot(season);
  }

  try {
    const [gamesRes, standingsRes, parkFactorMap] = await Promise.all([
      fetchAllSupabasePages<SupabaseGameLite>(() =>
        supabase!
          .from("games")
          .select(
            "id, game_date, season, game_type, status, home_team_id, away_team_id, home_score, away_score",
            { count: "exact" }
          )
          .eq("season", season)
      ),
      getStandings(season, "regular").catch(() => []),
      getCanonicalRunParkFactorMap("multi").catch(() => ({} as Record<string, number>)),
    ]);

    const rawGames = Array.isArray(gamesRes.data) ? gamesRes.data : [];
    const finalGames = rawGames
      .filter((g) => {
        if (!isFinalStatus(g.status)) return false;
        const hId = Number(g.home_team_id);
        const aId = Number(g.away_team_id);
        if (!LVBP_TEAM_SET.has(hId) || !LVBP_TEAM_SET.has(aId)) return false;
        return (
          typeof g.home_score === "number" &&
          typeof g.away_score === "number"
        );
      })
      .sort((a, b) => String(a.game_date || "").localeCompare(String(b.game_date || "")));

    if (finalGames.length === 0) {
      const fb = buildFallbackSnapshot(season);
      if (Object.keys(parkFactorMap).length > 0) {
        fb.parkFactorMap = parkFactorMap;
        fb.parkFactorSource = "canonical";
      }
      snapshotCache.set(season, fb);
      return fb;
    }

    const gameIds = finalGames.map((g) => Number(g.id));
    const gameDateById = new Map<number, string>();
    for (const g of finalGames) {
      gameDateById.set(Number(g.id), String(g.game_date || ""));
    }

    const [battingRows, pitchingRows] = await Promise.all([
      fetchInChunks<SupabaseBattingLite>(
        gameIds,
        "batting_stats",
        "game_id, player_id, team_id, ab, r, h, doubles, triples, hr, rbi, bb, so, hbp, sf, sh, players(full_name)"
      ),
      fetchInChunks<SupabasePitchingLite>(
        gameIds,
        "pitching_stats",
        "game_id, player_id, team_id, ip_string, ip_decimal, h, r, er, bb, so, hr, hbp, players(full_name)"
      ),
    ]);

    // 1. Rating interno por equipo (desde getStandings — nunca se expone "ELO" en UI)
    const internalRatingByTeam = new Map<number, number>();
    for (const s of standingsRes) {
      if (typeof s.eloRating === "number" && Number.isFinite(s.eloRating) && s.eloRating > 0) {
        internalRatingByTeam.set(s.teamId, s.eloRating);
      }
    }

    // 2. Agregados por equipo a partir de marcadores finales
    const teamAcc = new Map<
      number,
      {
        games: number;
        wins: number;
        coverMinus15: number;
        runsFor: number;
        runsAgainst: number;
        gameTotals: number[];
        teamTotals: number[];
        batPa: number;
        batSo: number;
        pitOuts: number;
        pitEr: number;
        pitHr: number;
        pitBb: number;
        pitHbp: number;
        pitSo: number;
      }
    >();

    for (const id of LVBP_TEAM_IDS) {
      teamAcc.set(id, {
        games: 0,
        wins: 0,
        coverMinus15: 0,
        runsFor: 0,
        runsAgainst: 0,
        gameTotals: [],
        teamTotals: [],
        batPa: 0,
        batSo: 0,
        pitOuts: 0,
        pitEr: 0,
        pitHr: 0,
        pitBb: 0,
        pitHbp: 0,
        pitSo: 0,
      });
    }

    let totalTeamRuns = 0;
    let totalTeamGames = 0;

    for (const g of finalGames) {
      const hId = Number(g.home_team_id);
      const aId = Number(g.away_team_id);
      const hScore = Number(g.home_score ?? 0);
      const aScore = Number(g.away_score ?? 0);
      const total = hScore + aScore;

      const hAcc = teamAcc.get(hId);
      const aAcc = teamAcc.get(aId);
      if (hAcc) {
        hAcc.games += 1;
        hAcc.runsFor += hScore;
        hAcc.runsAgainst += aScore;
        hAcc.gameTotals.push(total);
        hAcc.teamTotals.push(hScore);
        if (hScore > aScore) {
          hAcc.wins += 1;
          if (hScore - aScore >= 2) hAcc.coverMinus15 += 1;
        }
      }
      if (aAcc) {
        aAcc.games += 1;
        aAcc.runsFor += aScore;
        aAcc.runsAgainst += hScore;
        aAcc.gameTotals.push(total);
        aAcc.teamTotals.push(aScore);
        if (aScore > hScore) {
          aAcc.wins += 1;
          if (aScore - hScore >= 2) aAcc.coverMinus15 += 1;
        }
      }

      totalTeamRuns += hScore + aScore;
      totalTeamGames += 2;
    }

    // 3. Agregados de bateadores y conteos de liga
    const battersById = new Map<number, BatterSeasonStats>();
    const teamRecentGames = new Map<number, string[]>();
    const playerRecentAppearances = new Map<string, number>(); // key: teamId:playerId
    let lgPa = 0;
    let lgH = 0;
    let lg2B = 0;
    let lg3B = 0;
    let lgHr = 0;
    let lgR = 0;
    let lgRbi = 0;
    let lgSo = 0;

    for (const id of LVBP_TEAM_IDS) {
      const dates = finalGames
        .filter((g) => Number(g.home_team_id) === id || Number(g.away_team_id) === id)
        .map((g) => String(g.game_date || ""))
        .slice(-8);
      teamRecentGames.set(id, dates);
    }

    for (const row of battingRows) {
      const pid = Number(row.player_id);
      const tid = Number(row.team_id);
      if (!pid || !LVBP_TEAM_SET.has(tid)) continue;

      const ab = Number(row.ab ?? 0);
      const bb = Number(row.bb ?? 0);
      const hbp = Number(row.hbp ?? 0);
      const sf = Number(row.sf ?? 0);
      const sh = Number(row.sh ?? 0);
      const pa = ab + bb + hbp + sf + sh;
      if (pa <= 0) continue;

      const h = Number(row.h ?? 0);
      const doubles = Number(row.doubles ?? 0);
      const triples = Number(row.triples ?? 0);
      const hr = Number(row.hr ?? 0);
      const r = Number(row.r ?? 0);
      const rbi = Number(row.rbi ?? 0);
      const so = Number(row.so ?? 0);
      const singles = Math.max(0, h - doubles - triples - hr);
      const tb = singles + 2 * doubles + 3 * triples + 4 * hr;

      lgPa += pa;
      lgH += h;
      lg2B += doubles;
      lg3B += triples;
      lgHr += hr;
      lgR += r;
      lgRbi += rbi;
      lgSo += so;

      const tAcc = teamAcc.get(tid);
      if (tAcc) {
        tAcc.batPa += pa;
        tAcc.batSo += so;
      }

      const name = extractPlayerName(row.players);
      let acc = battersById.get(pid);
      if (!acc) {
        acc = {
          playerId: pid,
          playerName: name || `Pelotero #${pid}`,
          teamId: tid,
          gamesPlayed: 0,
          plateAppearances: 0,
          ab: 0,
          h: 0,
          doubles: 0,
          triples: 0,
          hr: 0,
          r: 0,
          rbi: 0,
          bb: 0,
          hbp: 0,
          sf: 0,
          gameLogs: [],
        };
        battersById.set(pid, acc);
      } else if (name && acc.playerName.startsWith("Pelotero #")) {
        acc.playerName = name;
      }

      // Si un jugador cambió de equipo, usar su equipo más reciente
      acc.teamId = tid;
      acc.gamesPlayed += 1;
      acc.plateAppearances += pa;
      acc.ab += ab;
      acc.h += h;
      acc.doubles += doubles;
      acc.triples += triples;
      acc.hr += hr;
      acc.r += r;
      acc.rbi += rbi;
      acc.bb += bb;
      acc.hbp += hbp;
      acc.sf += sf;
      acc.gameLogs.push({
        gameId: Number(row.game_id),
        h,
        tb,
        r,
        rbi,
        hr,
        pa,
      });

      const gDate = gameDateById.get(Number(row.game_id)) || "";
      const recentWindow = teamRecentGames.get(tid) || [];
      if (gDate && recentWindow.includes(gDate)) {
        const key = `${tid}:${pid}`;
        playerRecentAppearances.set(key, (playerRecentAppearances.get(key) || 0) + 1);
      }
    }

    // Reconstruir lineup reciente por equipo (hasta 9 bateadores regulares)
    const recentLineupByTeam = new Map<number, number[]>();
    for (const tid of LVBP_TEAM_IDS) {
      const candidates = Array.from(battersById.values())
        .filter((b) => b.teamId === tid && b.plateAppearances >= 8)
        .sort((a, b) => {
          const recA = playerRecentAppearances.get(`${tid}:${a.playerId}`) || 0;
          const recB = playerRecentAppearances.get(`${tid}:${b.playerId}`) || 0;
          if (recB !== recA) return recB - recA;
          return b.plateAppearances - a.plateAppearances;
        })
        .slice(0, 9)
        .map((b) => b.playerId);
      recentLineupByTeam.set(tid, candidates);
    }

    // 4. Agregados de pitcheo y abridores (filas con outs >= 6 tratadas como salidas relevantes)
    const startersById = new Map<number, StarterSeasonStats>();
    const startersByNormalizedName = new Map<string, StarterSeasonStats[]>();
    let lgPitOuts = 0;
    let lgPitEr = 0;
    let lgPitHr = 0;
    let lgPitBb = 0;
    let lgPitHbp = 0;
    let lgPitSo = 0;

    for (const row of pitchingRows) {
      const pid = Number(row.player_id);
      const tid = Number(row.team_id);
      if (!pid || !LVBP_TEAM_SET.has(tid)) continue;

      const outs =
        row.ip_string != null
          ? parseIpToOuts(row.ip_string)
          : Math.round(Number(row.ip_decimal ?? 0) * 3);
      if (outs <= 0) continue;

      const h = Number(row.h ?? 0);
      const er = Number(row.er ?? 0);
      const bb = Number(row.bb ?? 0);
      const so = Number(row.so ?? 0);
      const hr = Number(row.hr ?? 0);
      const hbp = Number(row.hbp ?? 0);

      lgPitOuts += outs;
      lgPitEr += er;
      lgPitHr += hr;
      lgPitBb += bb;
      lgPitHbp += hbp;
      lgPitSo += so;

      const tAcc = teamAcc.get(tid);
      if (tAcc) {
        tAcc.pitOuts += outs;
        tAcc.pitEr += er;
        tAcc.pitHr += hr;
        tAcc.pitBb += bb;
        tAcc.pitHbp += hbp;
        tAcc.pitSo += so;
      }

      if (outs >= 6) {
        const name = extractPlayerName(row.players);
        let sAcc = startersById.get(pid);
        if (!sAcc) {
          sAcc = {
            playerId: pid,
            playerName: name || `Lanzador #${pid}`,
            teamId: tid,
            gamesStarted: 0,
            outs: 0,
            er: 0,
            h: 0,
            bb: 0,
            hbp: 0,
            so: 0,
            hr: 0,
            startLogs: [],
          };
          startersById.set(pid, sAcc);
        } else if (name && sAcc.playerName.startsWith("Lanzador #")) {
          sAcc.playerName = name;
        }
        sAcc.teamId = tid;
        sAcc.gamesStarted += 1;
        sAcc.outs += outs;
        sAcc.er += er;
        sAcc.h += h;
        sAcc.bb += bb;
        sAcc.hbp += hbp;
        sAcc.so += so;
        sAcc.hr += hr;
        sAcc.startLogs.push({
          gameId: Number(row.game_id),
          outs,
          so,
          er,
        });
      }
    }

    for (const s of startersById.values()) {
      const key = normalizeName(s.playerName);
      if (!key) continue;
      const list = startersByNormalizedName.get(key) || [];
      list.push(s);
      startersByNormalizedName.set(key, list);
    }

    // 5. Promedios de liga reales
    const lgFip =
      computeFIP(
        { hr: lgPitHr, bb: lgPitBb, hbp: lgPitHbp, so: lgPitSo, outs: lgPitOuts },
        DEFAULT_LEAGUE_PITCHING_CONSTANTS.lvbp.cFip
      ) ?? DEFAULT_LEAGUE_AVERAGES.fip;

    const lgSingles = Math.max(0, lgH - lg2B - lg3B - lgHr);
    const starterArr = Array.from(startersById.values()).filter((s) => s.gamesStarted > 0);
    const starterTotalOuts = starterArr.reduce((sum, s) => sum + s.outs, 0);
    const starterTotalStarts = starterArr.reduce((sum, s) => sum + s.gamesStarted, 0);

    const league: LeaguePropAverages = {
      runsPerTeamGame:
        totalTeamGames > 0 ? totalTeamRuns / totalTeamGames : DEFAULT_LEAGUE_AVERAGES.runsPerTeamGame,
      fip: lgFip,
      strikeoutRatePerPa: lgPa > 0 ? lgSo / lgPa : DEFAULT_LEAGUE_AVERAGES.strikeoutRatePerPa,
      hitsPerPa: lgPa > 0 ? lgH / lgPa : DEFAULT_LEAGUE_AVERAGES.hitsPerPa,
      singlesPerPa: lgPa > 0 ? lgSingles / lgPa : DEFAULT_LEAGUE_AVERAGES.singlesPerPa,
      doublesPerPa: lgPa > 0 ? lg2B / lgPa : DEFAULT_LEAGUE_AVERAGES.doublesPerPa,
      triplesPerPa: lgPa > 0 ? lg3B / lgPa : DEFAULT_LEAGUE_AVERAGES.triplesPerPa,
      hrPerPa: lgPa > 0 ? lgHr / lgPa : DEFAULT_LEAGUE_AVERAGES.hrPerPa,
      runsPerPa: lgPa > 0 ? lgR / lgPa : DEFAULT_LEAGUE_AVERAGES.runsPerPa,
      rbiPerPa: lgPa > 0 ? lgRbi / lgPa : DEFAULT_LEAGUE_AVERAGES.rbiPerPa,
      starterK9: lgPitOuts > 0 ? (lgPitSo * 27) / lgPitOuts : DEFAULT_LEAGUE_AVERAGES.starterK9,
      starterEr9: lgPitOuts > 0 ? (lgPitEr * 27) / lgPitOuts : DEFAULT_LEAGUE_AVERAGES.starterEr9,
      starterAvgOuts:
        starterTotalStarts > 0 ? starterTotalOuts / starterTotalStarts : DEFAULT_LEAGUE_AVERAGES.starterAvgOuts,
    };

    // 6. Construir TeamPropBaseline por equipo con hit rates reales
    const teams: Record<number, TeamPropBaseline> = {};
    for (const tid of LVBP_TEAM_IDS) {
      const acc = teamAcc.get(tid)!;
      const teamFip =
        computeFIP(
          { hr: acc.pitHr, bb: acc.pitBb, hbp: acc.pitHbp, so: acc.pitSo, outs: acc.pitOuts },
          DEFAULT_LEAGUE_PITCHING_CONSTANTS.lvbp.cFip
        ) ?? league.fip;

      const overByLine: Record<number, HitRate> = {};
      for (const line of TOTAL_LINES) {
        overByLine[line] = toHitRate(
          acc.gameTotals.filter((t) => t > line).length,
          acc.gameTotals.length
        );
      }

      const teamTotalOverByLine: Record<number, HitRate> = {};
      for (const line of TEAM_TOTAL_LINES) {
        teamTotalOverByLine[line] = toHitRate(
          acc.teamTotals.filter((t) => t > line).length,
          acc.teamTotals.length
        );
      }

      teams[tid] = {
        teamId: tid,
        gamesPlayed: acc.games,
        runsPerGame: acc.games > 0 ? acc.runsFor / acc.games : league.runsPerTeamGame,
        runsAllowedPerGame: acc.games > 0 ? acc.runsAgainst / acc.games : league.runsPerTeamGame,
        bullpenFip: teamFip,
        strikeoutRatePerPa: acc.batPa > 0 ? acc.batSo / acc.batPa : league.strikeoutRatePerPa,
        internalStrengthRating: internalRatingByTeam.get(tid) ?? null,
        winHitRate: acc.games > 0 ? toHitRate(acc.wins, acc.games) : undefined,
        coverMinus15HitRate: acc.games > 0 ? toHitRate(acc.coverMinus15, acc.games) : undefined,
        overByLine: acc.gameTotals.length > 0 ? overByLine : undefined,
        teamTotalOverByLine: acc.teamTotals.length > 0 ? teamTotalOverByLine : undefined,
      };
    }

    const snapshot: SeasonPropsSnapshot = {
      season,
      mode: "supabase_live",
      gamesAnalyzed: finalGames.length,
      parkFactorMap,
      parkFactorSource: Object.keys(parkFactorMap).length > 0 ? "canonical" : "static",
      teams,
      league,
      battersById,
      recentLineupByTeam,
      startersById,
      startersByNormalizedName,
      expiresAt: now + SNAPSHOT_TTL_MS,
    };

    snapshotCache.set(season, snapshot);
    return snapshot;
  } catch (err) {
    console.warn("Error cargando snapshot de probabilidades en Supabase:", err);
    return buildFallbackSnapshot(season);
  }
}

function findStarterStats(
  snapshot: SeasonPropsSnapshot,
  starter?: { id?: number; fullName: string }
): StarterSeasonStats | undefined {
  if (!starter) return undefined;
  if (starter.id && snapshot.startersById.has(starter.id)) {
    return snapshot.startersById.get(starter.id);
  }
  const key = normalizeName(starter.fullName);
  const matches = snapshot.startersByNormalizedName.get(key) || [];
  return matches.length === 1 ? matches[0] : undefined;
}

function buildBatterPropsForTeam(params: {
  snapshot: SeasonPropsSnapshot;
  teamId: number;
  confirmedLineup: Array<{ playerId: number; fullName: string; battingOrder: number }>;
  park: ParkFactor;
  oppPitchingFactor: number;
}): { list: BatterPropProjection[]; source: "confirmed" | "recent" | "none" } {
  const team = getTeam(params.teamId);

  if (params.confirmedLineup.length > 0) {
    const list: BatterPropProjection[] = [];
    for (const slot of params.confirmedLineup) {
      const stats = params.snapshot.battersById.get(slot.playerId);
      if (!stats) continue;
      list.push(
        projectBatterProps(stats, team.abbreviation, {
          battingOrder: slot.battingOrder,
          isConfirmedLineup: true,
          park: params.park,
          oppPitchingFactor: params.oppPitchingFactor,
          leagueAverages: params.snapshot.league,
        })
      );
    }
    if (list.length > 0) {
      return { list, source: "confirmed" };
    }
  }

  const recentIds = params.snapshot.recentLineupByTeam.get(params.teamId) || [];
  if (recentIds.length > 0) {
    const list: BatterPropProjection[] = [];
    recentIds.forEach((pid, idx) => {
      const stats = params.snapshot.battersById.get(pid);
      if (!stats) return;
      list.push(
        projectBatterProps(stats, team.abbreviation, {
          battingOrder: idx + 1,
          isConfirmedLineup: false,
          park: params.park,
          oppPitchingFactor: params.oppPitchingFactor,
          leagueAverages: params.snapshot.league,
        })
      );
    });
    if (list.length > 0) {
      return { list, source: "recent" };
    }
  }

  return { list: [], source: "none" };
}

/**
 * Carga la cartelera diaria enriquecida con datos reales de Supabase,
 * factores de parque canónicos, abridores probables y lineups.
 */
export async function loadDailyProjectionCard(
  dateStr: string,
  overrideLeagueGames: FullCalendarGame[] | undefined,
  season: number,
  postseasonGames?: FullCalendarGame[]
): Promise<{ card: DailyProjectionCard; simulatorBaselines: SimulatorBaselines }> {
  const [snapshot, scheduleGames] = await Promise.all([
    loadSeasonPropsSnapshot(season),
    fetchScheduleEnrichment(dateStr),
  ]);

  const dataMeta: DataSourceMeta = {
    season,
    mode: snapshot.mode,
    gamesAnalyzed: snapshot.gamesAnalyzed,
    parkFactorSource: snapshot.parkFactorSource,
    lineupSource: "none",
  };

  const baseCard = getDailyProjectionCard(dateStr, overrideLeagueGames, {
    season,
    teamBaselines: snapshot.teams,
    leagueAverages: snapshot.league,
    dataMeta,
    postseasonGames,
  });

  const simulatorBaselines: SimulatorBaselines = {
    season,
    mode: snapshot.mode,
    gamesAnalyzed: snapshot.gamesAnalyzed,
    teams: snapshot.teams,
    league: snapshot.league,
    parkFactors: buildParkFactorCatalog(snapshot.parkFactorMap),
  };

  if (baseCard.projections.length === 0) {
    return { card: baseCard, simulatorBaselines };
  }

  let hasAnyConfirmed = false;
  let hasAnyRecent = false;

  const enrichedProjections: GameProjection[] = baseCard.projections.map((proj) => {
    const canonicalFactor = resolveCanonicalFactorForStadium(
      proj.stadium,
      proj.homeTeamId,
      snapshot.parkFactorMap
    );
    const park = resolveParkFactor(proj.stadium, canonicalFactor);

    const schedMatch = matchScheduleEnrichment(
      proj.gameDate,
      proj.homeTeamId,
      proj.awayTeamId,
      scheduleGames
    );

    const homeStarterStats = findStarterStats(snapshot, schedMatch?.homeProbableStarter);
    const awayStarterStats = findStarterStats(snapshot, schedMatch?.awayProbableStarter);

    const model = projectMatchup(proj.homeTeamId, proj.awayTeamId, park, {
      teamBaselines: snapshot.teams,
      leagueAverages: snapshot.league,
      homeStarter: homeStarterStats,
      awayStarter: awayStarterStats,
    });

    const homeBase = snapshot.teams[proj.homeTeamId];
    const awayBase = snapshot.teams[proj.awayTeamId];
    const lgRuns = Math.max(2.5, snapshot.league.runsPerTeamGame);
    const homeOppPitchFactor = (awayBase?.bullpenFip ?? snapshot.league.fip) / Math.max(2.5, snapshot.league.fip);
    const awayOppPitchFactor = (homeBase?.bullpenFip ?? snapshot.league.fip) / Math.max(2.5, snapshot.league.fip);

    const awayBatters = buildBatterPropsForTeam({
      snapshot,
      teamId: proj.awayTeamId,
      confirmedLineup: schedMatch?.awayLineup || [],
      park,
      oppPitchingFactor: awayOppPitchFactor,
    });
    const homeBatters = buildBatterPropsForTeam({
      snapshot,
      teamId: proj.homeTeamId,
      confirmedLineup: schedMatch?.homeLineup || [],
      park,
      oppPitchingFactor: homeOppPitchFactor,
    });

    if (awayBatters.source === "confirmed" || homeBatters.source === "confirmed") {
      hasAnyConfirmed = true;
    }
    if (awayBatters.source === "recent" || homeBatters.source === "recent") {
      hasAnyRecent = true;
    }

    const awayStarterProps = projectStarterProps({
      starterName: schedMatch?.awayProbableStarter?.fullName,
      starterId: schedMatch?.awayProbableStarter?.id,
      teamId: proj.awayTeamId,
      teamAbbr: proj.awayTeamAbbr,
      stats: awayStarterStats,
      park,
      oppStrikeoutRate: homeBase?.strikeoutRatePerPa,
      oppOffenseFactor: (homeBase?.runsPerGame ?? lgRuns) / lgRuns,
      leagueAverages: snapshot.league,
    });

    const homeStarterProps = projectStarterProps({
      starterName: schedMatch?.homeProbableStarter?.fullName,
      starterId: schedMatch?.homeProbableStarter?.id,
      teamId: proj.homeTeamId,
      teamAbbr: proj.homeTeamAbbr,
      stats: homeStarterStats,
      park,
      oppStrikeoutRate: awayBase?.strikeoutRatePerPa,
      oppOffenseFactor: (awayBase?.runsPerGame ?? lgRuns) / lgRuns,
      leagueAverages: snapshot.league,
    });

    return {
      ...proj,
      parkFactor: park,
      homeProbableStarter: schedMatch?.homeProbableStarter?.fullName,
      awayProbableStarter: schedMatch?.awayProbableStarter?.fullName,
      homeLineupSource: homeBatters.source,
      awayLineupSource: awayBatters.source,
      model,
      batterProps: {
        away: awayBatters.list,
        home: homeBatters.list,
      },
      starterProps: {
        away: awayStarterProps,
        home: homeStarterProps,
      },
    };
  });

  const finalMeta: DataSourceMeta = {
    ...dataMeta,
    lineupSource: hasAnyConfirmed ? "confirmed" : hasAnyRecent ? "recent" : "none",
  };

  return {
    card: {
      ...baseCard,
      projections: enrichedProjections,
      topProps: extractTopProps(enrichedProjections, 6),
      dataMeta: finalMeta,
    },
    simulatorBaselines,
  };
}
