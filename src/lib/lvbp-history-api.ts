import { getPlayerHeadshotUrl, LVBP_TEAMS } from "@/lib/constants";
import { formatHistoricalPlayerName } from "@/lib/historical-player-name";
import {
  normalizeSearchText,
  scorePlayerMatch,
  tokenizeSearch,
} from "@/lib/player-search-utils";
import {
  BattingStats,
  FieldingStats,
  PitchingStats,
  TeamStanding,
} from "@/types/sports";
import {
  CollectiveBattingTeam,
  CollectiveFieldingTeam,
  CollectivePitchingTeam,
  CollectiveStatsResult,
} from "@/types/collective";

const DEFAULT_TIMEOUT_MS = 12_000;
const HISTORICAL_REVALIDATE_S = 86_400;

const CODE_TO_TEAM_ID: Record<string, number> = {
  LEO: 695,
  CAR: 695,
  MAG: 696,
  TIB: 698,
  LAG: 698,
  TIG: 699,
  ARA: 699,
  CDL: 693,
  LAR: 693,
  AGU: 692,
  ZUL: 692,
  ANZ: 694,
  BRA: 697,
  MAR: 697,
};

const HISTORICAL_TEAM_NAMES: Record<string, string> = {
  ACA: "Llaneros de Acarigua",
  AGU: "Águilas del Zulia",
  ANZ: "Caribes de Anzoátegui",
  BRA: "Bravos de Margarita",
  CDL: "Cardenales de Lara",
  CER: "Cervecería Caracas",
  EOR: "Orientales",
  GAV: "Gavilanes",
  LEO: "Leones del Caracas",
  MAG: "Navegantes del Magallanes",
  OCC: "Pastora de Occidente",
  ORI: "Oriente",
  PAM: "Licoreros de Pampero",
  PAS: "Pastora",
  PDL: "Pastora de Los Llanos",
  PDV: "Patriotas de Venezuela",
  PET: "Petroleros de Cabimas",
  POR: "Llaneros de Portuguesa",
  SDV: "Sabios de Vargas",
  SMA: "Santa Marta",
  TIB: "Tiburones de La Guaira",
  TIG: "Tigres de Aragua",
  VAL: "Industriales de Valencia",
};

function getHistoricalTeamBadgeUrl(code: string): string {
  const safeCode = (code || "LVBP").replace(/[^A-Z0-9]/gi, "").slice(0, 4).toUpperCase() || "LVBP";
  const fontSize = safeCode.length >= 4 ? 28 : 34;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="18" fill="#0D152B" stroke="#1D2B4E" stroke-width="6"/><text x="60" y="68" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="${fontSize}" fill="#FDB827" letter-spacing="1">${safeCode}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function isHistoricalArchiveSeason(season: number): boolean {
  return Number.isFinite(season) && season <= 2024 && season >= 1946;
}

export function toArchiveSeasonCode(season: number): string {
  if (season === 1946) return "1946";
  return `${season}-${String(season + 1).slice(-2)}`;
}

export function toArchivePhaseCode(phase: string): string {
  const norm = (phase || "R").trim().toLowerCase();
  if (norm === "all" || norm === "todas") return "";
  if (norm === "d" || norm === "round_robin" || norm === "08") return "08";
  if (norm === "l" || norm === "semifinal" || norm === "01") return "01";
  if (norm === "f" || norm === "final" || norm === "00") return "00";
  if (norm === "03" || norm === "playoff") return "03";
  if (norm === "02" || norm === "comodin") return "02";
  return "09";
}

function getHistoricalPlayerAvatarUrl(pidRaw: string): string {
  const clean = (pidRaw || "").trim();
  if (/^[a-zA-Z0-9_-]+$/.test(clean)) {
    return `/api/history/players/${encodeURIComponent(clean)}/photo`;
  }
  return getPlayerHeadshotUrl(0);
}

function stableNumericId(raw: string): number {
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) || 1;
}

function resolveTeamInfo(teamCode: string | null | undefined, fallbackName?: string | null) {
  const code = (teamCode || "LVBP").trim().toUpperCase();
  const mappedId = CODE_TO_TEAM_ID[code];
  if (mappedId && LVBP_TEAMS[mappedId]) {
    const t = LVBP_TEAMS[mappedId];
    return {
      teamId: t.id,
      teamName: fallbackName || t.name,
      teamAbbr: code,
      logoUrl: t.logoUrl,
    };
  }
  return {
    teamId: -stableNumericId(code),
    teamName: fallbackName || HISTORICAL_TEAM_NAMES[code] || code,
    teamAbbr: code,
    logoUrl: getHistoricalTeamBadgeUrl(code),
  };
}

function outsToInningsDisplay(outs: number): string {
  const whole = Math.floor(outs / 3);
  const rem = outs % 3;
  return `${whole}.${rem}`;
}

function ipStrToOuts(ipStr: string | null | undefined): number {
  if (!ipStr) return 0;
  const clean = String(ipStr).trim();
  const parts = clean.split(".");
  const whole = parseInt(parts[0] || "0", 10) || 0;
  const frac = parseInt(parts[1] || "0", 10) || 0;
  return whole * 3 + Math.min(2, Math.max(0, frac));
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const parsed = Number(v);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function isHistoryApiConfigured(): boolean {
  const url = (process.env.LVBP_HISTORY_API_URL || "").trim();
  const key = (process.env.LVBP_HISTORY_API_KEY || "").trim();
  return Boolean(url && key && key !== "CHANGE_ME");
}

export async function fetchHistoryJson<T>(
  path: string,
  revalidateSeconds = HISTORICAL_REVALIDATE_S
): Promise<T> {
  const baseUrl = (process.env.LVBP_HISTORY_API_URL || "").trim().replace(/\/+$/, "");
  const apiKey = (process.env.LVBP_HISTORY_API_KEY || "").trim();
  if (!baseUrl || !apiKey || apiKey === "CHANGE_ME") {
    throw new Error("Archivo histórico no configurado en el servidor");
  }
  const target = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(target, {
    method: "GET",
    headers: {
      "X-API-Key": apiKey,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    next: revalidateSeconds > 0 ? { revalidate: revalidateSeconds } : undefined,
  });

  if (!res.ok) {
    throw new Error(`Error del archivo histórico (${res.status})`);
  }
  return (await res.json()) as T;
}

interface RawPaginated<T> {
  items: T[];
  limit: number;
  offset: number;
  count: number;
}

export async function getHistoricalSeasonsList() {
  const data = await fetchHistoryJson<
    RawPaginated<{
      season: string;
      year_start: number | null;
      teams_list: string | null;
      players_count: number | null;
      champion: string | null;
      runner_up: string | null;
      mvp: string | null;
      pitcher_of_year: string | null;
      rookie_of_year: string | null;
    }>
  >("/v1/seasons?limit=120&offset=0");
  return data.items || [];
}

export async function searchHistoricalPlayers(params: {
  q?: string;
  season?: string;
  limit?: number;
  offset?: number;
}) {
  const qs = new URLSearchParams();
  if (params.q && params.q.trim()) qs.set("q", params.q.trim());
  if (params.season && params.season.trim()) qs.set("season", params.season.trim());
  qs.set("limit", String(Math.min(100, Math.max(1, params.limit ?? 30))));
  qs.set("offset", String(Math.max(0, params.offset ?? 0)));
  return fetchHistoryJson<
    RawPaginated<{
      player_id: string;
      full_name: string | null;
      birth_date: string | null;
      birth_city: string | null;
      birth_state: string | null;
      birth_country: string | null;
      bats: string | null;
      throws: string | null;
      height: string | null;
      weight: string | null;
      position: string | null;
      first_season: string | null;
      last_season: string | null;
      extra?: Record<string, unknown>;
    }>
  >(`/v1/players?${qs.toString()}`);
}

export async function searchHistoricalPlayersSmart(params: {
  q?: string;
  season?: string;
  limit?: number;
  offset?: number;
}) {
  const limit = Math.min(100, Math.max(1, params.limit ?? 30));
  const rawQ = (params.q || "").trim();

  const normalizeItems = <
    T extends {
      player_id: string;
      full_name: string | null;
      extra?: Record<string, unknown>;
    },
  >(
    items: readonly T[] | undefined
  ): T[] => {
    const out: T[] = [];
    for (const item of items || []) {
      const formatted = formatHistoricalPlayerName({
        full_name: item.full_name,
        player_id: item.player_id,
        extra: item.extra,
      });
      const cleanName = (formatted || item.full_name || "").trim();
      if (!cleanName || /^\d+$/.test(cleanName)) continue;
      if (/^\d+$/.test((item.player_id || "").trim()) && !formatted) continue;
      out.push({ ...item, full_name: cleanName });
    }
    return out;
  };

  const rankByQuery = <T extends { full_name: string | null }>(
    items: T[],
    query: string
  ): T[] => {
    if (!query || items.length === 0) return items;
    const scored = items.map((item, index) => ({
      item,
      index,
      score: scorePlayerMatch(query, { name: item.full_name || "" }),
    }));
    const anyPositive = scored.some((s) => s.score > 0);
    if (!anyPositive) return items;
    return scored
      .filter((s) => s.score > 0)
      .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.index - b.index))
      .map((s) => s.item);
  };

  const primary = await searchHistoricalPlayers({ ...params, q: rawQ, limit });
  let items = normalizeItems(primary.items);

  if (rawQ && items.length === 0) {
    const normQ = normalizeSearchText(rawQ);
    const tokens = tokenizeSearch(rawQ);

    // Reintento A: versión sin tildes ni puntuación
    if (normQ && normQ !== rawQ.toLowerCase()) {
      const retryAscii = await searchHistoricalPlayers({
        ...params,
        q: normQ,
        limit: Math.max(limit, 40),
      });
      items = normalizeItems(retryAscii.items);
    }

    // Reintento B: buscar por apellido (último token >= 3 letras o el más largo) y filtrar en memoria
    if (items.length === 0 && tokens.length >= 2) {
      const longTokens = tokens.filter((t) => t.length >= 3);
      const fallbackToken =
        tokens[tokens.length - 1].length >= 3
          ? tokens[tokens.length - 1]
          : longTokens.sort((a, b) => b.length - a.length)[0];
      if (fallbackToken) {
        const retryLast = await searchHistoricalPlayers({
          ...params,
          q: fallbackToken,
          limit: 60,
          offset: 0,
        });
        const candidates = normalizeItems(retryLast.items);
        const filtered = candidates.filter(
          (c) => scorePlayerMatch(rawQ, { name: c.full_name || "" }) > 0
        );
        if (filtered.length > 0) items = filtered;
      }
    }

    // Reintento C: posible typo en 1 token >= 4 letras -> consultar prefijo de 4 letras
    if (items.length === 0 && tokens.length === 1 && tokens[0].length >= 4) {
      const prefix = tokens[0].slice(0, 4);
      const retryPrefix = await searchHistoricalPlayers({
        ...params,
        q: prefix,
        limit: 60,
        offset: 0,
      });
      const candidates = normalizeItems(retryPrefix.items);
      const filtered = candidates.filter(
        (c) => scorePlayerMatch(rawQ, { name: c.full_name || "" }) > 0
      );
      if (filtered.length > 0) items = filtered;
    }
  }

  const ranked = rawQ ? rankByQuery(items, rawQ) : items;
  const finalItems = ranked.slice(0, limit);

  return {
    ...primary,
    items: finalItems,
    count: finalItems.length,
  };
}

export async function getHistoricalPlayerDetail(playerId: string) {
  const safeId = encodeURIComponent(playerId.trim());
  const [profile, gamelogs, splits, vs] = await Promise.all([
    fetchHistoryJson<{
      player: Record<string, unknown>;
      batting: Array<Record<string, unknown>>;
      pitching: Array<Record<string, unknown>>;
      fielding: Array<Record<string, unknown>>;
      mlb: Array<Record<string, unknown>>;
    }>(`/v1/players/${safeId}`),
    fetchHistoryJson<RawPaginated<Record<string, unknown>>>(
      `/v1/players/${safeId}/gamelogs?limit=150&offset=0`
    ).catch(() => ({ items: [], count: 0, limit: 150, offset: 0 })),
    fetchHistoryJson<RawPaginated<Record<string, unknown>>>(
      `/v1/players/${safeId}/splits?limit=150&offset=0`
    ).catch(() => ({ items: [], count: 0, limit: 150, offset: 0 })),
    fetchHistoryJson<RawPaginated<Record<string, unknown>>>(
      `/v1/players/${safeId}/vs?limit=150&offset=0`
    ).catch(() => ({ items: [], count: 0, limit: 150, offset: 0 })),
  ]);

  return {
    ...profile,
    gamelogs: gamelogs.items || [],
    splits: splits.items || [],
    vs: vs.items || [],
  };
}

interface RawSeasonDetail {
  season: Record<string, unknown>;
  team_seasons: Array<{
    season: string;
    team_code: string;
    phase: string;
    team_name: string | null;
    manager: string | null;
    g: number | null;
    w: number | null;
    l: number | null;
    pct: number | null;
    gb: string | null;
    rs: number | null;
    ra: number | null;
    standings_rank: number | null;
    extra: Record<string, unknown>;
  }>;
}

export async function getHistoricalStandings(
  season: number,
  phase: string
): Promise<TeamStanding[]> {
  const seasonCode = toArchiveSeasonCode(season);
  const phaseCode = toArchivePhaseCode(phase) || "09";
  const detail = await fetchHistoryJson<RawSeasonDetail>(
    `/v1/seasons/${encodeURIComponent(seasonCode)}`
  );

  const rows = (detail.team_seasons || []).filter(
    (r) => !phaseCode || r.phase === phaseCode
  );
  if (rows.length === 0) return [];

  const sorted = [...rows].sort((a, b) => {
    const pctDiff = num(b.pct) - num(a.pct);
    if (Math.abs(pctDiff) > 0.0001) return pctDiff;
    return num(b.w) - num(a.w);
  });

  const leader = sorted[0];
  const leaderW = num(leader?.w);
  const leaderL = num(leader?.l);

  return sorted.map((row, idx) => {
    const info = resolveTeamInfo(row.team_code, row.team_name);
    const w = num(row.w);
    const l = num(row.l);
    const gp = num(row.g, w + l);
    const rs = num(row.rs);
    const ra = num(row.ra);
    const pct = gp > 0 ? num(row.pct, w / gp) : 0;
    const pythDenom = rs * rs + ra * ra;
    const pythPct = pythDenom > 0 ? (rs * rs) / pythDenom : pct;
    const gbVal =
      idx === 0
        ? "-"
        : row.gb && row.gb.trim() !== ""
          ? row.gb
          : (((leaderW - w) + (l - leaderL)) / 2).toFixed(1).replace(/\.0$/, "");
    const extra = row.extra || {};

    return {
      teamId: info.teamId,
      teamName: info.teamName,
      abbreviation: info.teamAbbr,
      logoUrl: info.logoUrl,
      gamesPlayed: gp,
      wins: w,
      losses: l,
      pct,
      gamesBack: gbVal,
      runsScored: rs,
      runsAllowed: ra,
      runDifferential: rs - ra,
      homeRecord: String(extra.Cas ?? extra.CAS ?? "-"),
      awayRecord: String(extra.Vis ?? extra.VIS ?? "-"),
      streak: String(extra.Rac ?? extra.RAC ?? "-"),
      last10: String(extra.U10 ?? "-"),
      pythagoreanPct: pythPct,
      expectedWins: Math.round(pythPct * gp),
      expectedLosses: Math.max(0, gp - Math.round(pythPct * gp)),
      eloRating: Math.round(
        1500 +
          400 *
            Math.log10(
              Math.min(0.85, Math.max(0.15, pythPct)) /
                (1 - Math.min(0.85, Math.max(0.15, pythPct)))
            )
      ),
    };
  });
}

async function buildTeamMaps(seasonCode: string, phaseCode: string) {
  const detail = await fetchHistoryJson<RawSeasonDetail>(
    `/v1/seasons/${encodeURIComponent(seasonCode)}`
  ).catch(() => ({ season: {}, team_seasons: [] }));
  const teamGamesMap: Record<number, number> = {};
  const teamWinPctMap: Record<number, number> = {};
  let maxGames = 0;

  for (const row of detail.team_seasons || []) {
    if (phaseCode && row.phase !== phaseCode) continue;
    const info = resolveTeamInfo(row.team_code, row.team_name);
    const g = num(row.g, num(row.w) + num(row.l));
    const pct = g > 0 ? num(row.pct, num(row.w) / g) : 0;
    teamGamesMap[info.teamId] = g;
    teamWinPctMap[info.teamId] = pct;
    if (g > maxGames) maxGames = g;
  }
  return { teamGamesMap, teamWinPctMap, maxGames };
}

export async function getHistoricalBattingStats(
  season: number,
  phase: string,
  teamId: string,
  limit: number,
  minAb: number
) {
  const seasonCode = toArchiveSeasonCode(season);
  const phaseCode = toArchivePhaseCode(phase);
  const qs = new URLSearchParams({
    limit: "1000",
    offset: "0",
    phase: phaseCode || "all",
  });

  const [resp, maps] = await Promise.all([
    fetchHistoryJson<RawPaginated<Record<string, unknown>>>(
      `/v1/seasons/${encodeURIComponent(seasonCode)}/batting?${qs.toString()}`
    ),
    buildTeamMaps(seasonCode, phaseCode),
  ]);

  const targetTeamId = teamId !== "all" ? parseInt(teamId, 10) : null;
  const stats: BattingStats[] = [];

  for (const r of resp.items || []) {
    const ab = num(r.ab);
    if (ab < minAb) continue;
    const info = resolveTeamInfo(String(r.team_code || ""));
    if (targetTeamId !== null && info.teamId !== targetTeamId) continue;

    const h = num(r.h);
    const bb = num(r.bb);
    const hbp = num(r.hbp);
    const sf = num(r.sf);
    const sh = num(r.sh);
    const pa = r.pa !== null && r.pa !== undefined ? num(r.pa) : ab + bb + hbp + sf + sh;
    const doubles = num(r.doubles);
    const triples = num(r.triples);
    const hr = num(r.hr);
    const avg = ab > 0 ? num(r.avg, h / ab) : 0;
    const obpDen = ab + bb + hbp + sf;
    const obp = num(r.obp, obpDen > 0 ? (h + bb + hbp) / obpDen : 0);
    const slg = ab > 0 ? num(r.slg, (h + doubles + 2 * triples + 3 * hr) / ab) : 0;
    const pidRaw = String(r.player_id || "");
    const numericPid = stableNumericId(pidRaw);

    stats.push({
      playerId: numericPid,
      playerName:
        formatHistoricalPlayerName({
          full_name: r.full_name as string | null | undefined,
          player_id: pidRaw,
          extra: r.extra as Record<string, unknown> | undefined,
        }) || pidRaw,
      playerAvatar: getHistoricalPlayerAvatarUrl(pidRaw),
      teamId: info.teamId,
      teamName: info.teamName,
      teamAbbr: info.teamAbbr,
      teamLogo: info.logoUrl,
      games: num(r.g),
      atBats: ab,
      plateAppearances: pa,
      pa,
      runs: num(r.r),
      hits: h,
      doubles,
      triples,
      homeRuns: hr,
      rbi: num(r.rbi),
      walks: bb,
      strikeouts: num(r.so),
      stolenBases: num(r.sb),
      caughtStealing: num(r.cs),
      gidp: num(r.gdp),
      hbp,
      sf,
      sh,
      avg,
      obp,
      slg,
      ops: num(r.ops, obp + slg),
      iso: Math.max(0, slg - avg),
      babip: num(r.babip),
    });
    if (stats.length >= limit) break;
  }

  return { stats, ...maps };
}

export async function getHistoricalPitchingStats(
  season: number,
  phase: string,
  teamId: string,
  limit: number,
  minIp: number
) {
  const seasonCode = toArchiveSeasonCode(season);
  const phaseCode = toArchivePhaseCode(phase);
  const qs = new URLSearchParams({
    limit: "1000",
    offset: "0",
    phase: phaseCode || "all",
  });

  const [resp, maps] = await Promise.all([
    fetchHistoryJson<RawPaginated<Record<string, unknown>>>(
      `/v1/seasons/${encodeURIComponent(seasonCode)}/pitching?${qs.toString()}`
    ),
    buildTeamMaps(seasonCode, phaseCode),
  ]);

  const targetTeamId = teamId !== "all" ? parseInt(teamId, 10) : null;
  const stats: PitchingStats[] = [];

  for (const r of resp.items || []) {
    const outs = num(r.outs, ipStrToOuts(String(r.ip_str || "")));
    const ipDecimal = outs / 3;
    if (ipDecimal < minIp) continue;
    const info = resolveTeamInfo(String(r.team_code || ""));
    if (targetTeamId !== null && info.teamId !== targetTeamId) continue;

    const bb = num(r.bb);
    const so = num(r.so);
    const er = num(r.er);
    const h = num(r.h);
    const pidRaw = String(r.player_id || "");

    stats.push({
      playerId: stableNumericId(pidRaw),
      playerName:
        formatHistoricalPlayerName({
          full_name: r.full_name as string | null | undefined,
          player_id: pidRaw,
          extra: r.extra as Record<string, unknown> | undefined,
        }) || pidRaw,
      playerAvatar: getHistoricalPlayerAvatarUrl(pidRaw),
      teamId: info.teamId,
      teamName: info.teamName,
      teamAbbr: info.teamAbbr,
      teamLogo: info.logoUrl,
      games: num(r.g),
      gamesStarted: num(r.gs),
      inningsPitched: ipDecimal,
      inningsDisplay: String(r.ip_str || outsToInningsDisplay(outs)),
      hits: h,
      runs: num(r.r),
      earnedRuns: er,
      walks: bb,
      strikeouts: so,
      homeRuns: num(r.hr),
      hbp: num(r.hbp),
      era: ipDecimal > 0 ? num(r.era, (er * 9) / ipDecimal) : 0,
      whip: ipDecimal > 0 ? num(r.whip, (bb + h) / ipDecimal) : 0,
      kPer9: ipDecimal > 0 ? num(r.so9, (so * 9) / ipDecimal) : 0,
      bbPer9: ipDecimal > 0 ? num(r.bb9, (bb * 9) / ipDecimal) : 0,
      kToBb: bb > 0 ? num(r.so_bb, so / bb) : so,
      saves: num(r.sv),
      wins: num(r.w),
      losses: num(r.l),
    });
    if (stats.length >= limit) break;
  }

  return { stats, ...maps };
}

export async function getHistoricalFieldingStats(
  season: number,
  phase: string,
  teamId: string,
  limit: number,
  minTc: number
) {
  const seasonCode = toArchiveSeasonCode(season);
  const phaseCode = toArchivePhaseCode(phase);
  const qs = new URLSearchParams({
    limit: "1000",
    offset: "0",
    phase: phaseCode || "all",
  });

  const [resp, maps] = await Promise.all([
    fetchHistoryJson<RawPaginated<Record<string, unknown>>>(
      `/v1/seasons/${encodeURIComponent(seasonCode)}/fielding?${qs.toString()}`
    ),
    buildTeamMaps(seasonCode, phaseCode),
  ]);

  const targetTeamId = teamId !== "all" ? parseInt(teamId, 10) : null;
  const stats: FieldingStats[] = [];

  for (const r of resp.items || []) {
    const po = num(r.po);
    const a = num(r.a);
    const e = num(r.e);
    const tc = num(r.tc, po + a + e);
    if (tc < minTc) continue;
    const info = resolveTeamInfo(String(r.team_code || ""));
    if (targetTeamId !== null && info.teamId !== targetTeamId) continue;

    const outs = num(r.outs, ipStrToOuts(String(r.inn_str || "")));
    const pidRaw = String(r.player_id || "");

    stats.push({
      playerId: stableNumericId(pidRaw),
      playerName:
        formatHistoricalPlayerName({
          full_name: r.full_name as string | null | undefined,
          player_id: pidRaw,
          extra: r.extra as Record<string, unknown> | undefined,
        }) || pidRaw,
      playerAvatar: getHistoricalPlayerAvatarUrl(pidRaw),
      teamId: info.teamId,
      teamName: info.teamName,
      teamAbbr: info.teamAbbr,
      teamLogo: info.logoUrl,
      position: String(r.pos || "IF"),
      games: num(r.g),
      gamesStarted: num(r.gs),
      innings: String(r.inn_str || outsToInningsDisplay(outs)),
      inningsDecimal: outs / 3,
      putouts: po,
      assists: a,
      errors: e,
      totalChances: tc,
      fieldingPct: tc > 0 ? num(r.pct, (po + a) / tc) : 0,
      doublePlays: num(r.dp),
      triplePlays: num(r.tp),
      passedBalls: num(r.pb),
    });
    if (stats.length >= limit) break;
  }

  return { stats, ...maps };
}

export async function getHistoricalCollectiveStats(
  season: number,
  phase: string
): Promise<CollectiveStatsResult> {
  const [batRes, pitRes, fldRes, standings] = await Promise.all([
    getHistoricalBattingStats(season, phase, "all", 1000, 0),
    getHistoricalPitchingStats(season, phase, "all", 1000, 0),
    getHistoricalFieldingStats(season, phase, "all", 1000, 0),
    getHistoricalStandings(season, phase).catch(() => [] as TeamStanding[]),
  ]);

  const standingMap = new Map<number, TeamStanding>();
  for (const s of standings) standingMap.set(s.teamId, s);

  const batByTeam = new Map<number, CollectiveBattingTeam>();
  for (const row of batRes.stats) {
    const cur = batByTeam.get(row.teamId) || {
      teamId: row.teamId,
      teamName: row.teamName,
      teamAbbr: row.teamAbbr,
      logo: row.teamLogo,
      games: standingMap.get(row.teamId)?.gamesPlayed ?? batRes.teamGamesMap[row.teamId] ?? 0,
      pa: 0,
      ab: 0,
      r: 0,
      h: 0,
      doubles: 0,
      triples: 0,
      hr: 0,
      gidp: 0,
      rbi: 0,
      bb: 0,
      so: 0,
      sb: 0,
      avg: 0,
      avgStr: ".000",
      obp: 0,
      obpStr: ".000",
      slg: 0,
      slgStr: ".000",
      ops: 0,
      opsStr: ".000",
      lob: 0,
      babip: 0,
      babipStr: ".000",
      isLeones: row.teamId === 695,
    };
    cur.pa += row.pa ?? row.atBats;
    cur.ab += row.atBats;
    cur.r += row.runs;
    cur.h += row.hits;
    cur.doubles += row.doubles;
    cur.triples += row.triples;
    cur.hr += row.homeRuns;
    cur.gidp += row.gidp ?? 0;
    cur.rbi += row.rbi;
    cur.bb += row.walks;
    cur.so += row.strikeouts;
    cur.sb += row.stolenBases;
    batByTeam.set(row.teamId, cur);
  }

  const batting = Array.from(batByTeam.values()).map((t) => {
    const avg = t.ab > 0 ? t.h / t.ab : 0;
    const obp = t.pa > 0 ? (t.h + t.bb) / t.pa : avg;
    const tb = t.h + t.doubles + 2 * t.triples + 3 * t.hr;
    const slg = t.ab > 0 ? tb / t.ab : 0;
    const ops = obp + slg;
    const babipDen = t.ab - t.so - t.hr;
    const babip = babipDen > 0 ? (t.h - t.hr) / babipDen : 0;
    return {
      ...t,
      avg,
      avgStr: avg.toFixed(3).replace(/^0/, ""),
      obp,
      obpStr: obp.toFixed(3).replace(/^0/, ""),
      slg,
      slgStr: slg.toFixed(3).replace(/^0/, ""),
      ops,
      opsStr: ops.toFixed(3).replace(/^0/, ""),
      babip,
      babipStr: babip.toFixed(3).replace(/^0/, ""),
    };
  });

  const pitOutsMap = new Map<number, number>();
  const pitByTeam = new Map<number, CollectivePitchingTeam>();
  for (const row of pitRes.stats) {
    const cur = pitByTeam.get(row.teamId) || {
      teamId: row.teamId,
      teamName: row.teamName,
      teamAbbr: row.teamAbbr,
      logo: row.teamLogo,
      games: standingMap.get(row.teamId)?.gamesPlayed ?? pitRes.teamGamesMap[row.teamId] ?? 0,
      wins: standingMap.get(row.teamId)?.wins ?? 0,
      losses: standingMap.get(row.teamId)?.losses ?? 0,
      era: 0,
      eraStr: "0.00",
      whip: 0,
      whipStr: "0.00",
      sv: 0,
      holds: 0,
      blownSaves: 0,
      ip: 0,
      ipStr: "0.0",
      h: 0,
      r: 0,
      er: 0,
      bb: 0,
      so: 0,
      hr: 0,
      gidp: 0,
      k9: 0,
      k9Str: "0.0",
      bb9: 0,
      bb9Str: "0.0",
      kbb: 0,
      kbbStr: "0.00",
      baa: 0,
      baaStr: ".000",
      isLeones: row.teamId === 695,
    };
    pitOutsMap.set(row.teamId, (pitOutsMap.get(row.teamId) ?? 0) + Math.round(row.inningsPitched * 3));
    cur.h += row.hits;
    cur.r += row.runs;
    cur.er += row.earnedRuns;
    cur.bb += row.walks;
    cur.so += row.strikeouts;
    cur.hr += row.homeRuns;
    cur.sv += row.saves ?? 0;
    pitByTeam.set(row.teamId, cur);
  }

  const pitching = Array.from(pitByTeam.values()).map((t) => {
    const outs = pitOutsMap.get(t.teamId) ?? 0;
    const ip = outs / 3;
    const era = ip > 0 ? (t.er * 9) / ip : 0;
    const whip = ip > 0 ? (t.bb + t.h) / ip : 0;
    const k9 = ip > 0 ? (t.so * 9) / ip : 0;
    const bb9 = ip > 0 ? (t.bb * 9) / ip : 0;
    const kbb = t.bb > 0 ? t.so / t.bb : t.so;
    return {
      ...t,
      ip,
      ipStr: outsToInningsDisplay(outs),
      era,
      eraStr: era.toFixed(2),
      whip,
      whipStr: whip.toFixed(2),
      k9,
      k9Str: k9.toFixed(1),
      bb9,
      bb9Str: bb9.toFixed(1),
      kbb,
      kbbStr: kbb.toFixed(2),
    };
  });

  const fldOutsMap = new Map<number, number>();
  const fldByTeam = new Map<number, CollectiveFieldingTeam>();
  for (const row of fldRes.stats) {
    const cur = fldByTeam.get(row.teamId) || {
      teamId: row.teamId,
      teamName: row.teamName,
      teamAbbr: row.teamAbbr,
      logo: row.teamLogo,
      games: standingMap.get(row.teamId)?.gamesPlayed ?? fldRes.teamGamesMap[row.teamId] ?? 0,
      innings: "0.0",
      po: 0,
      a: 0,
      e: 0,
      tc: 0,
      fpct: 0,
      fpctStr: ".000",
      dp: 0,
      tp: 0,
      pb: 0,
      cs: 0,
      sb: 0,
      csPct: 0,
      csPctStr: ".000",
      rf9: 0,
      rf9Str: "0.00",
      isLeones: row.teamId === 695,
    };
    fldOutsMap.set(row.teamId, (fldOutsMap.get(row.teamId) ?? 0) + Math.round((row.inningsDecimal ?? 0) * 3));
    cur.po += row.putouts;
    cur.a += row.assists;
    cur.e += row.errors;
    cur.tc += row.totalChances;
    cur.dp += row.doublePlays;
    cur.tp += row.triplePlays ?? 0;
    cur.pb += row.passedBalls ?? 0;
    fldByTeam.set(row.teamId, cur);
  }

  const fielding = Array.from(fldByTeam.values()).map((t) => {
    const outs = fldOutsMap.get(t.teamId) ?? 0;
    const ip = outs / 3;
    const fpct = t.tc > 0 ? (t.po + t.a) / t.tc : 0;
    const rf9 = ip > 0 ? ((t.po + t.a) * 9) / ip : 0;
    return {
      ...t,
      innings: outsToInningsDisplay(outs),
      fpct,
      fpctStr: fpct.toFixed(3).replace(/^0/, ""),
      rf9,
      rf9Str: rf9.toFixed(2),
    };
  });

  const bestAvg = [...batting].sort((a, b) => b.avg - a.avg)[0];
  const bestOps = [...batting].sort((a, b) => b.ops - a.ops)[0];
  const bestHr = [...batting].sort((a, b) => b.hr - a.hr)[0];
  const bestR = [...batting].sort((a, b) => b.r - a.r)[0];

  const bestEra = [...pitching].sort((a, b) => a.era - b.era)[0];
  const bestWhip = [...pitching].sort((a, b) => a.whip - b.whip)[0];
  const bestSo = [...pitching].sort((a, b) => b.so - a.so)[0];
  const bestSv = [...pitching].sort((a, b) => b.sv - a.sv)[0];

  const bestFpct = [...fielding].sort((a, b) => b.fpct - a.fpct)[0];
  const fewestE = [...fielding].sort((a, b) => a.e - b.e)[0];
  const bestDp = [...fielding].sort((a, b) => b.dp - a.dp)[0];

  return {
    pitchingRole: "all",
    batting,
    pitching,
    fielding,
    battingKpis: {
      avgVal: bestAvg?.avgStr ?? ".000",
      avgTeam: bestAvg?.teamName ?? "-",
      opsVal: bestOps?.opsStr ?? ".000",
      opsTeam: bestOps?.teamName ?? "-",
      hrVal: String(bestHr?.hr ?? 0),
      hrTeam: bestHr?.teamName ?? "-",
      rVal: String(bestR?.r ?? 0),
      rTeam: bestR?.teamName ?? "-",
    },
    pitchingKpis: {
      eraVal: bestEra?.eraStr ?? "0.00",
      eraTeam: bestEra?.teamName ?? "-",
      whipVal: bestWhip?.whipStr ?? "0.00",
      whipTeam: bestWhip?.teamName ?? "-",
      soVal: String(bestSo?.so ?? 0),
      soTeam: bestSo?.teamName ?? "-",
      svVal: String(bestSv?.sv ?? 0),
      svTeam: bestSv?.teamName ?? "-",
    },
    fieldingKpis: {
      fpctVal: bestFpct?.fpctStr ?? ".000",
      fpctTeam: bestFpct?.teamName ?? "-",
      eVal: String(fewestE?.e ?? 0),
      eTeam: fewestE?.teamName ?? "-",
      dpVal: String(bestDp?.dp ?? 0),
      dpTeam: bestDp?.teamName ?? "-",
      csPctVal: ".000",
      csPctTeam: "-",
    },
  };
}
