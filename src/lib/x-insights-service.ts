import { createHmac, timingSafeEqual } from "node:crypto";
import {
  SignedLvbpContextToken,
  XInsightFocus,
  XInsightsResponseData,
} from "@/types/x-insights";
import { TeamStanding } from "@/types/sports";
import {
  BatterLeaderItem,
  HeadToHeadRecord,
  LastGameDetail,
  LeonesAdvancedStats,
  PitcherLeaderItem,
  TrendGameItem,
} from "@/types/leones-stats";
import { RachasTabData } from "@/types/streaks";
import { CollectiveStatsResult } from "@/types/collective";
import { SeasonWpaLeader } from "@/types/wpa";
import { ACTIVE_SEASON, formatSeason } from "./constants";
import { getStandings } from "./supabase";
import {
  getCaracasTeamLeaders,
  getHeadToHeadRecords,
  getLastGameDetail,
  getLeonesAdvancedStats,
  getRecentTrends,
} from "./leones-stats-service";
import { getStreaksData } from "./streaks-service";
import { getCollectiveStats } from "./collective";
import { fetchSeasonWpaLeaders } from "./wpa-engine";
import {
  buildGeminiGenerationConfig,
  buildXInsightsPrompt,
  DEFAULT_GEMINI_MODEL,
  isValidXInsightFocus,
  LvbpContextSnapshot,
  normalizeXInsightsResponse,
  sanitizeManualContext,
  XInsightsError,
} from "./x-insights-core";

export * from "./x-insights-core";

const LEONES_TEAM_ID = 695;
const CACHE_TTL_MS = 5 * 60 * 1000;
const GEMINI_TIMEOUT_MS = 25_000;

export interface GenerateXInsightsOptions {
  focus?: XInsightFocus;
  manualContext?: string;
  forceRefresh?: boolean;
  season?: number;
  snapshot?: LvbpContextSnapshot;
}

interface CacheEntry {
  expiresAt: number;
  data: XInsightsResponseData;
}

const xInsightsCache = new Map<string, CacheEntry>();
const SNAPSHOT_CACHE_TTL_MS = 3 * 60 * 1000;
const snapshotCache = new Map<number, { expiresAt: number; data: LvbpContextSnapshot }>();

export function clearXInsightsCache(): void {
  xInsightsCache.clear();
  snapshotCache.clear();
}

function formatStandingPct(pct: number): string {
  if (!Number.isFinite(pct) || pct <= 0) return ".000";
  return pct.toFixed(3).replace(/^0/, "");
}

function buildLastGameHeadline(lastGame: LastGameDetail | null): string {
  if (!lastGame) return "Sin juegos finalizados registrados en la temporada";
  const leonesScore = lastGame.isHomeLeones ? lastGame.homeScore : lastGame.awayScore;
  const oppScore = lastGame.isHomeLeones ? lastGame.awayScore : lastGame.homeScore;
  const oppName = lastGame.isHomeLeones ? lastGame.awayTeamName : lastGame.homeTeamName;
  const verb = lastGame.leonesWon ? "Victoria" : "Derrota";
  const loc = lastGame.isHomeLeones ? "en casa vs" : "de visitante @";
  return `${verb} ${leonesScore}-${oppScore} ${loc} ${oppName} (${lastGame.gameDateFormatted})`;
}

function buildCacheKey(season: number, focus: XInsightFocus, manualContext?: string): string {
  const normalizedManual = sanitizeManualContext(manualContext).toLowerCase();
  return `${season}:${focus}:${normalizedManual}`;
}

function cloneResponseData(data: XInsightsResponseData, cached: boolean): XInsightsResponseData {
  return {
    ...data,
    cached,
    contextSummary: { ...data.contextSummary },
    drafts: data.drafts.map((d) => ({
      ...d,
      tweets: [...d.tweets],
      pollOptions: d.pollOptions ? [...d.pollOptions] : undefined,
      cardSuggestion: { ...d.cardSuggestion },
    })),
  };
}

function computeRank<T>(
  items: T[],
  targetPredicate: (item: T) => boolean,
  compareFn: (a: T, b: T) => number
): number | null {
  if (!items.length) return null;
  const sorted = [...items].sort(compareFn);
  const idx = sorted.findIndex(targetPredicate);
  return idx >= 0 ? idx + 1 : null;
}

const DEFAULT_ADVANCED_STATS: LeonesAdvancedStats = {
  totalGames: 0,
  record: "0-0",
  homeRecord: "0-0",
  awayRecord: "0-0",
  nightRecord: "0-0",
  dayRecord: "0-0",
  shutouts: 0,
  streak: "-",
  extraInning: "0-0",
  last10: "0-0",
  withRondon: "0-0",
  withoutRondon: "0-0",
  oneRun: "0-0",
  remontados: 0,
  up: "0-0",
  terreneadas: 0,
  pechofriadas: 0,
  starters: "0-0",
  relievers: "0-0",
  saves: 0,
  oct: "0G-0P",
  nov: "0G-0P",
  dec: "0G-0P",
  daysRecord: {
    lunes: "0G-0P",
    martes: "0G-0P",
    miercoles: "0G-0P",
    jueves: "0G-0P",
    viernes: "0G-0P",
    sabado: "0G-0P",
    domingo: "0G-0P",
  },
};

const DEFAULT_STREAKS_DATA: RachasTabData = {
  teamStreaks: {
    general: { category: "General", streak: "-", trend: "neutral", details: "", count: 0 },
    home: { category: "Local", streak: "-", trend: "neutral", details: "", count: 0 },
    away: { category: "Visitante", streak: "-", trend: "neutral", details: "", count: 0 },
    rivals: [],
  },
  hittingStreaks: [],
  onBaseStreaks: [],
  pitchingStreaks: [],
  updatedAt: "",
};

const DEFAULT_COLLECTIVE_STATS: CollectiveStatsResult = {
  batting: [],
  pitching: [],
  fielding: [],
  battingKpis: {
    avgVal: ".000",
    avgTeam: "-",
    opsVal: ".000",
    opsTeam: "-",
    hrVal: "0",
    hrTeam: "-",
    rVal: "0",
    rTeam: "-",
  },
  pitchingKpis: {
    eraVal: "0.00",
    eraTeam: "-",
    whipVal: "0.00",
    whipTeam: "-",
    soVal: "0",
    soTeam: "-",
    svVal: "0",
    svTeam: "-",
  },
  fieldingKpis: {
    fpctVal: ".000",
    fpctTeam: "-",
    eVal: "0",
    eTeam: "-",
    dpVal: "0",
    dpTeam: "-",
    csPctVal: ".000",
    csPctTeam: "-",
  },
};

function settledValue<T>(result: PromiseSettledResult<T>, fallback: T): T {
  return result.status === "fulfilled" && result.value !== undefined && result.value !== null
    ? result.value
    : fallback;
}

function withSoftTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}

export async function collectLvbpContextSnapshot(
  season = ACTIVE_SEASON
): Promise<LvbpContextSnapshot> {
  const cachedSnapshot = snapshotCache.get(season);
  if (cachedSnapshot && cachedSnapshot.expiresAt > Date.now()) {
    return cachedSnapshot.data;
  }

  const [
    standingsRes,
    advStatsRes,
    lastGameRes,
    trendsRes,
    leadersRes,
    h2hRes,
    streaksRes,
    collectiveRes,
    wpaRes,
  ] = await Promise.allSettled([
    getStandings(season, "regular"),
    getLeonesAdvancedStats(season),
    getLastGameDetail(season),
    getRecentTrends(10, season),
    getCaracasTeamLeaders(season),
    getHeadToHeadRecords(season),
    getStreaksData(season),
    getCollectiveStats(season, "R"),
    withSoftTimeout(fetchSeasonWpaLeaders(season), 2_500, []),
  ]);

  const standings: TeamStanding[] = settledValue(standingsRes, []);
  const advStats: LeonesAdvancedStats = settledValue(advStatsRes, DEFAULT_ADVANCED_STATS);
  const lastGame: LastGameDetail | null = settledValue(lastGameRes, null);
  const recentTrends: TrendGameItem[] = settledValue(trendsRes, []);
  const leaders: { batters: BatterLeaderItem[]; pitchers: PitcherLeaderItem[] } = settledValue(
    leadersRes,
    { batters: [], pitchers: [] }
  );
  const h2h: HeadToHeadRecord[] = settledValue(h2hRes, []);
  const streaks: RachasTabData = settledValue(streaksRes, DEFAULT_STREAKS_DATA);
  const collective: CollectiveStatsResult = settledValue(collectiveRes, DEFAULT_COLLECTIVE_STATS);
  const wpaLeadersRaw: SeasonWpaLeader[] = settledValue(wpaRes, []);

  const sortedStandings = [...standings].sort((a, b) => {
    if (b.pct !== a.pct) return b.pct - a.pct;
    return b.wins - a.wins;
  });

  const leonesIdx = sortedStandings.findIndex((t) => Number(t.teamId) === LEONES_TEAM_ID);
  const leonesStanding = leonesIdx >= 0 ? sortedStandings[leonesIdx] : undefined;
  const leonesPosition = leonesIdx >= 0 ? leonesIdx + 1 : 0;

  const standingRecord = leonesStanding
    ? `${leonesStanding.wins}-${leonesStanding.losses}`
    : advStats.record || "0-0";

  const batting = collective.batting || [];
  const pitching = collective.pitching || [];
  const fielding = collective.fielding || [];
  const pitchingWithIp = pitching.filter((p) => p.ip > 0);

  const snapshot: LvbpContextSnapshot = {
    season,
    seasonLabel: formatSeason(season),
    collectedAt: new Date().toISOString(),
    leonesSummary: {
      record: advStats.totalGames > 0 ? advStats.record : standingRecord,
      position: leonesPosition,
      gamesBack: String(leonesStanding?.gamesBack ?? "-"),
      pct: leonesStanding ? formatStandingPct(leonesStanding.pct) : ".000",
      totalGames: advStats.totalGames || leonesStanding?.gamesPlayed || 0,
      homeRecord: advStats.homeRecord || leonesStanding?.homeRecord || "0-0",
      awayRecord: advStats.awayRecord || leonesStanding?.awayRecord || "0-0",
      dayRecord: advStats.dayRecord || "0-0",
      nightRecord: advStats.nightRecord || "0-0",
      streak:
        advStats.streak && advStats.streak !== "-"
          ? advStats.streak
          : leonesStanding?.streak || streaks.teamStreaks?.general?.streak || "-",
      last10: advStats.last10 || leonesStanding?.last10 || "0-0",
      oneRun: advStats.oneRun || "0-0",
      extraInning: advStats.extraInning || "0-0",
      shutouts: advStats.shutouts || 0,
      remontados: advStats.remontados || 0,
      up: advStats.up || "0-0",
      terreneadas: advStats.terreneadas || 0,
      pechofriadas: advStats.pechofriadas || 0,
      starters: advStats.starters || "0-0",
      relievers: advStats.relievers || "0-0",
      saves: advStats.saves || 0,
      withRondon: advStats.withRondon || "0-0",
      withoutRondon: advStats.withoutRondon || "0-0",
      runsScored: leonesStanding?.runsScored ?? 0,
      runsAllowed: leonesStanding?.runsAllowed ?? 0,
      runDifferential: leonesStanding?.runDifferential ?? 0,
    },
    lastGame: lastGame
      ? {
          date: lastGame.gameDate,
          formattedDate: lastGame.gameDateFormatted,
          venue: lastGame.venue,
          homeTeam: lastGame.homeTeamName,
          homeAbbr: lastGame.homeTeamAbbr,
          homeScore: lastGame.homeScore,
          awayTeam: lastGame.awayTeamName,
          awayAbbr: lastGame.awayTeamAbbr,
          awayScore: lastGame.awayScore,
          isHomeLeones: lastGame.isHomeLeones,
          leonesWon: lastGame.leonesWon,
          headline: buildLastGameHeadline(lastGame),
          mvp: lastGame.mvp
            ? {
                name: lastGame.mvp.playerName,
                wpaTotal: Number(lastGame.mvp.wpaTotal.toFixed(3)),
                clutch: Number(lastGame.mvp.clutch.toFixed(3)),
                headline: lastGame.mvp.headline,
                statsSummary: lastGame.mvp.statsSummary,
              }
            : null,
        }
      : null,
    recentTrends: recentTrends.slice(0, 10).map((t) => ({
      fecha: t.fecha,
      rivalAbbr: t.rivalAbbr,
      rivalName: t.rivalName,
      isHome: t.isHome,
      score: t.score,
      won: t.won,
    })),
    teamLeaders: {
      batters: (leaders.batters || []).slice(0, 5).map((b) => ({
        name: b.playerName,
        avg: b.avg,
        hr: b.hr,
        rbi: b.rbi,
        ops: b.ops,
        ab: b.ab,
        h: b.h,
      })),
      pitchers: (leaders.pitchers || []).slice(0, 5).map((p) => ({
        name: p.playerName,
        era: p.era,
        whip: p.whip,
        ip: p.ip,
        so: p.so,
        bb: p.bb,
      })),
    },
    headToHead: h2h.map((r) => ({
      rivalName: r.rivalName,
      rivalAbbr: r.rivalAbbr,
      record: r.record,
      pct: r.pct,
      gamesPlayed: r.gamesPlayed,
      remainingGames: r.remainingGames,
      runDiff: r.runDiff,
      homeRecord: r.homeRecord,
      awayRecord: r.awayRecord,
      statusText: r.statusText,
    })),
    streaks: {
      general: streaks.teamStreaks?.general?.streak || "-",
      home: streaks.teamStreaks?.home?.streak || "-",
      away: streaks.teamStreaks?.away?.streak || "-",
      hitting: (streaks.hittingStreaks || []).slice(0, 4).map((s) => ({
        playerName: s.playerName,
        streakLength: s.streakLength,
        statsSummary: s.statsSummary,
      })),
      onBase: (streaks.onBaseStreaks || []).slice(0, 4).map((s) => ({
        playerName: s.playerName,
        streakLength: s.streakLength,
        statsSummary: s.statsSummary,
      })),
      pitching: (streaks.pitchingStreaks || []).slice(0, 4).map((s) => ({
        playerName: s.playerName,
        streakLength: s.streakLength,
        statsSummary: s.statsSummary,
      })),
    },
    wpaLeaders: [...wpaLeadersRaw]
      .sort((a, b) => Math.abs(b.wpa) - Math.abs(a.wpa))
      .slice(0, 8)
      .map((w) => ({
        player: w.player,
        type: w.type,
        games: w.games,
        wpa: Number(w.wpa.toFixed(3)),
        liAvg: Number(w.liAvg.toFixed(2)),
        clutch: Number(w.clutch.toFixed(3)),
      })),
    leagueStandings: sortedStandings.map((t, idx) => ({
      position: idx + 1,
      teamId: t.teamId,
      teamName: t.teamName,
      abbreviation: t.abbreviation,
      gamesPlayed: t.gamesPlayed,
      wins: t.wins,
      losses: t.losses,
      pct: formatStandingPct(t.pct),
      gamesBack: String(t.gamesBack ?? "-"),
      runsScored: t.runsScored,
      runsAllowed: t.runsAllowed,
      runDifferential: t.runDifferential,
      homeRecord: t.homeRecord,
      awayRecord: t.awayRecord,
      streak: t.streak,
      last10: t.last10,
    })),
    collectiveComparison: {
      leonesRanks: {
        opsRank: computeRank(batting, (t) => t.isLeones, (a, b) => b.ops - a.ops),
        avgRank: computeRank(batting, (t) => t.isLeones, (a, b) => b.avg - a.avg),
        hrRank: computeRank(batting, (t) => t.isLeones, (a, b) => b.hr - a.hr),
        runsRank: computeRank(batting, (t) => t.isLeones, (a, b) => b.r - a.r),
        eraRank: computeRank(
          pitchingWithIp.length ? pitchingWithIp : pitching,
          (t) => t.isLeones,
          (a, b) => a.era - b.era
        ),
        whipRank: computeRank(
          pitchingWithIp.length ? pitchingWithIp : pitching,
          (t) => t.isLeones,
          (a, b) => a.whip - b.whip
        ),
        soPitchingRank: computeRank(pitching, (t) => t.isLeones, (a, b) => b.so - a.so),
        fpctRank: computeRank(fielding, (t) => t.isLeones, (a, b) => b.fpct - a.fpct),
        totalTeams: Math.max(batting.length, pitching.length, sortedStandings.length, 8),
      },
      batting: batting.map((b) => ({
        teamName: b.teamName,
        teamAbbr: b.teamAbbr,
        isLeones: b.isLeones,
        games: b.games,
        r: b.r,
        h: b.h,
        hr: b.hr,
        bb: b.bb,
        so: b.so,
        sb: b.sb,
        avg: b.avgStr,
        obp: b.obpStr,
        slg: b.slgStr,
        ops: b.opsStr,
        lob: b.lob,
      })),
      pitching: pitching.map((p) => ({
        teamName: p.teamName,
        teamAbbr: p.teamAbbr,
        isLeones: p.isLeones,
        games: p.games,
        era: p.eraStr,
        whip: p.whipStr,
        sv: p.sv,
        holds: p.holds,
        blownSaves: p.blownSaves,
        so: p.so,
        bb: p.bb,
        hr: p.hr,
        k9: p.k9Str,
        bb9: p.bb9Str,
        baa: p.baaStr,
      })),
      fielding: fielding.map((f) => ({
        teamName: f.teamName,
        teamAbbr: f.teamAbbr,
        isLeones: f.isLeones,
        games: f.games,
        e: f.e,
        dp: f.dp,
        fpct: f.fpctStr,
        csPct: f.csPctStr,
      })),
    },
  };

  snapshotCache.set(season, {
    expiresAt: Date.now() + SNAPSHOT_CACHE_TTL_MS,
    data: snapshot,
  });

  return snapshot;
}

export function createSignedSnapshotToken(
  snapshot: LvbpContextSnapshot,
  secret: string,
  ttlMs = CACHE_TTL_MS
): SignedLvbpContextToken {
  const expiresAt = Date.now() + ttlMs;
  const payload = Buffer.from(JSON.stringify(snapshot), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret)
    .update(`${expiresAt}.${payload}`)
    .digest("base64url");
  return { payload, expiresAt, sig };
}

export function verifySignedSnapshotToken(
  token: unknown,
  secret: string
): LvbpContextSnapshot | null {
  if (!secret || !token || typeof token !== "object" || Array.isArray(token)) {
    return null;
  }
  const obj = token as Record<string, unknown>;
  const payload = typeof obj.payload === "string" ? obj.payload : "";
  const sig = typeof obj.sig === "string" ? obj.sig : "";
  const expiresAt = typeof obj.expiresAt === "number" ? obj.expiresAt : 0;

  if (!payload || !sig || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    return null;
  }

  const expectedSig = createHmac("sha256", secret)
    .update(`${expiresAt}.${payload}`)
    .digest("base64url");

  const actualBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (parsed && typeof parsed === "object" && typeof parsed.season === "number") {
      return parsed as LvbpContextSnapshot;
    }
  } catch {
    return null;
  }
  return null;
}

interface GeminiCandidatePart {
  text?: string;
  thought?: boolean;
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiCandidatePart[];
    };
    finishReason?: string;
  }>;
  error?: {
    message?: string;
  };
}

async function callGeminiGenerateEndpoint(
  endpoint: string,
  apiKey: string,
  prompt: string,
  generationConfig: Record<string, unknown>
): Promise<Response> {
  try {
    return await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }],
          },
        ],
        generationConfig,
      }),
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError")
    ) {
      throw new XInsightsError(
        "TIMEOUT",
        "Tiempo de espera agotado al consultar Gemini API. Intenta de nuevo.",
        504
      );
    }
    throw new XInsightsError(
      "UPSTREAM_ERROR",
      "Error de red al conectar con Gemini API.",
      502
    );
  }
}

export async function generateXInsightsWithGemini(
  options: GenerateXInsightsOptions = {}
): Promise<XInsightsResponseData> {
  const focus = options.focus ?? "auto";
  if (!isValidXInsightFocus(focus)) {
    throw new XInsightsError(
      "VALIDATION_ERROR",
      "Enfoque inválido. Usa: auto, postgame, tendencia, debate o hilo.",
      400
    );
  }

  const season =
    typeof options.season === "number" && Number.isInteger(options.season) && options.season >= 2000
      ? options.season
      : ACTIVE_SEASON;

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new XInsightsError(
      "MISSING_API_KEY",
      "Falta configurar GEMINI_API_KEY en el servidor.",
      503
    );
  }

  const model = (process.env.GEMINI_MODEL || "").trim() || DEFAULT_GEMINI_MODEL;
  const cacheKey = buildCacheKey(season, focus, options.manualContext);

  if (!options.forceRefresh) {
    const cached = xInsightsCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cloneResponseData(cached.data, true);
    }
    if (cached) {
      xInsightsCache.delete(cacheKey);
    }
  }

  const snapshot = options.snapshot ?? (await collectLvbpContextSnapshot(season));
  const prompt = buildXInsightsPrompt(snapshot, focus, options.manualContext);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  let res = await callGeminiGenerateEndpoint(
    endpoint,
    apiKey,
    prompt,
    buildGeminiGenerationConfig(model, true)
  );

  // Fallback si la versión del modelo no acepta thinkingConfig en generationConfig
  if (res.status === 400) {
    let errText = "";
    try {
      const errBody = (await res.clone().json()) as GeminiGenerateResponse;
      errText = errBody?.error?.message || "";
    } catch {
      errText = "";
    }
    if (/thinking/i.test(errText)) {
      res = await callGeminiGenerateEndpoint(
        endpoint,
        apiKey,
        prompt,
        buildGeminiGenerationConfig(model, false)
      );
    }
  }

  if (res.status === 401 || res.status === 403) {
    throw new XInsightsError(
      "UNAUTHORIZED",
      "La clave de Gemini API fue rechazada o no tiene permisos (401/403).",
      502
    );
  }

  if (res.status === 429) {
    throw new XInsightsError(
      "RATE_LIMIT",
      "Límite de solicitudes alcanzado en Gemini API (429). Intenta nuevamente en unos segundos.",
      429
    );
  }

  if (!res.ok) {
    let detail = "";
    try {
      const errBody = (await res.json()) as GeminiGenerateResponse;
      const rawMsg = errBody?.error?.message;
      if (typeof rawMsg === "string" && rawMsg.trim()) {
        detail = ` — ${rawMsg.trim().slice(0, 180)}`;
      }
    } catch {
      // ignorar si el cuerpo de error no es JSON
    }
    throw new XInsightsError(
      "UPSTREAM_ERROR",
      `Error al consultar Gemini API (HTTP ${res.status}, modelo ${model})${detail}`,
      502
    );
  }

  let payload: GeminiGenerateResponse;
  try {
    payload = (await res.json()) as GeminiGenerateResponse;
  } catch {
    throw new XInsightsError(
      "INVALID_RESPONSE",
      "Gemini devolvió una respuesta ilegible.",
      502
    );
  }

  const candidate = payload?.candidates?.[0];
  if (candidate?.finishReason === "SAFETY") {
    throw new XInsightsError(
      "INVALID_RESPONSE",
      "La generación fue bloqueada por los filtros de seguridad de Gemini.",
      502
    );
  }

  const rawText = (candidate?.content?.parts || [])
    .filter((part) => part?.thought !== true)
    .map((part) => (typeof part?.text === "string" ? part.text : ""))
    .join("")
    .trim();

  if (!rawText) {
    throw new XInsightsError(
      "INVALID_RESPONSE",
      "Gemini devolvió una respuesta vacía.",
      502
    );
  }

  const normalized = normalizeXInsightsResponse(rawText, snapshot, focus, model, false, {
    finishReason: candidate?.finishReason,
    chars: rawText.length,
  });
  xInsightsCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: cloneResponseData(normalized, false),
  });

  return normalized;
}
