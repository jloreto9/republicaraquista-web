import {
  XInsightCardVisualData,
  XInsightDraft,
  XInsightFocus,
  XInsightsContextSummary,
  XInsightsResponseData,
} from "@/types/x-insights";

export const MAX_MANUAL_CONTEXT_CHARS = 400;
export const MAX_TWEET_CHARS = 280;
export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
export const DEFAULT_SOURCE_FOOTER = "@RepubCaraquista • Datos LVBP verificados";

export const VALID_X_INSIGHT_FOCUSES: readonly XInsightFocus[] = [
  "auto",
  "postgame",
  "tendencia",
  "debate",
  "hilo",
] as const;

export type XInsightsErrorCode =
  | "MISSING_API_KEY"
  | "UNAUTHORIZED"
  | "RATE_LIMIT"
  | "TIMEOUT"
  | "INVALID_RESPONSE"
  | "UPSTREAM_ERROR"
  | "VALIDATION_ERROR";

export class XInsightsError extends Error {
  readonly code: XInsightsErrorCode;
  readonly status: number;

  constructor(code: XInsightsErrorCode, message: string, status: number) {
    super(message);
    this.name = "XInsightsError";
    this.code = code;
    this.status = status;
  }
}

export interface LvbpContextSnapshot {
  season: number;
  seasonLabel: string;
  collectedAt: string;
  leonesSummary: {
    record: string;
    position: number;
    gamesBack: string;
    pct: string;
    totalGames: number;
    homeRecord: string;
    awayRecord: string;
    dayRecord: string;
    nightRecord: string;
    streak: string;
    last10: string;
    oneRun: string;
    extraInning: string;
    shutouts: number;
    remontados: number;
    up: string;
    terreneadas: number;
    pechofriadas: number;
    starters: string;
    relievers: string;
    saves: number;
    withRondon: string;
    withoutRondon: string;
    runsScored: number;
    runsAllowed: number;
    runDifferential: number;
  };
  lastGame: {
    date: string;
    formattedDate: string;
    venue: string;
    homeTeam: string;
    homeAbbr: string;
    homeScore: number;
    awayTeam: string;
    awayAbbr: string;
    awayScore: number;
    isHomeLeones: boolean;
    leonesWon: boolean;
    headline: string;
    mvp: {
      name: string;
      wpaTotal: number;
      clutch: number;
      headline: string;
      statsSummary?: string;
    } | null;
  } | null;
  recentTrends: Array<{
    fecha: string;
    rivalAbbr: string;
    rivalName: string;
    isHome: boolean;
    score: string;
    won: boolean;
  }>;
  teamLeaders: {
    batters: Array<{
      name: string;
      avg: string;
      hr: number;
      rbi: number;
      ops: string;
      ab: number;
      h: number;
    }>;
    pitchers: Array<{
      name: string;
      era: string;
      whip: string;
      ip: string;
      so: number;
      bb: number;
    }>;
  };
  headToHead: Array<{
    rivalName: string;
    rivalAbbr: string;
    record: string;
    pct: string;
    gamesPlayed: number;
    remainingGames: number;
    runDiff: string;
    homeRecord: string;
    awayRecord: string;
    statusText: string;
  }>;
  streaks: {
    general: string;
    home: string;
    away: string;
    hitting: Array<{ playerName: string; streakLength: number; statsSummary: string }>;
    onBase: Array<{ playerName: string; streakLength: number; statsSummary: string }>;
    pitching: Array<{ playerName: string; streakLength: number; statsSummary: string }>;
  };
  wpaLeaders: Array<{
    player: string;
    type: "batter" | "pitcher";
    games: number;
    wpa: number;
    liAvg: number;
    clutch: number;
  }>;
  leagueStandings: Array<{
    position: number;
    teamId: number;
    teamName: string;
    abbreviation: string;
    gamesPlayed: number;
    wins: number;
    losses: number;
    pct: string;
    gamesBack: string;
    runsScored: number;
    runsAllowed: number;
    runDifferential: number;
    homeRecord: string;
    awayRecord: string;
    streak: string;
    last10: string;
  }>;
  collectiveComparison: {
    leonesRanks: {
      opsRank: number | null;
      avgRank: number | null;
      hrRank: number | null;
      runsRank: number | null;
      eraRank: number | null;
      whipRank: number | null;
      soPitchingRank: number | null;
      fpctRank: number | null;
      totalTeams: number;
    };
    batting: Array<{
      teamName: string;
      teamAbbr: string;
      isLeones: boolean;
      games: number;
      r: number;
      h: number;
      hr: number;
      bb: number;
      so: number;
      sb: number;
      avg: string;
      obp: string;
      slg: string;
      ops: string;
      lob: number;
    }>;
    pitching: Array<{
      teamName: string;
      teamAbbr: string;
      isLeones: boolean;
      games: number;
      era: string;
      whip: string;
      sv: number;
      holds: number;
      blownSaves: number;
      so: number;
      bb: number;
      hr: number;
      k9: string;
      bb9: string;
      baa: string;
    }>;
    fielding: Array<{
      teamName: string;
      teamAbbr: string;
      isLeones: boolean;
      games: number;
      e: number;
      dp: number;
      fpct: string;
      csPct: string;
    }>;
  };
}

export const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  required: ["contextSummary", "drafts"],
  properties: {
    contextSummary: {
      type: "OBJECT",
      required: ["leonesRecord", "leonesPosition", "streak", "lastGameHeadline"],
      properties: {
        leonesRecord: { type: "STRING" },
        leonesPosition: { type: "INTEGER" },
        streak: { type: "STRING" },
        lastGameHeadline: { type: "STRING" },
      },
    },
    drafts: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        required: [
          "id",
          "angleLabel",
          "format",
          "tweets",
          "backingFact",
          "engagementHook",
          "cardSuggestion",
        ],
        properties: {
          id: { type: "STRING" },
          angleLabel: { type: "STRING" },
          format: { type: "STRING", enum: ["single", "thread"] },
          tweets: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
          backingFact: { type: "STRING" },
          engagementHook: { type: "STRING" },
          pollOptions: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
          cardSuggestion: {
            type: "OBJECT",
            required: [
              "kicker",
              "headline",
              "primaryStatValue",
              "primaryStatLabel",
              "comparisonText",
              "sourceFooter",
            ],
            properties: {
              kicker: { type: "STRING" },
              headline: { type: "STRING" },
              primaryStatValue: { type: "STRING" },
              primaryStatLabel: { type: "STRING" },
              comparisonText: { type: "STRING" },
              sourceFooter: { type: "STRING" },
            },
          },
        },
      },
    },
  },
} as const;

export function isValidXInsightFocus(value: unknown): value is XInsightFocus {
  return (
    typeof value === "string" &&
    (VALID_X_INSIGHT_FOCUSES as readonly string[]).includes(value)
  );
}

export function sanitizeManualContext(manualContext?: string): string {
  if (!manualContext || typeof manualContext !== "string") return "";
  return manualContext
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_MANUAL_CONTEXT_CHARS);
}

export function sanitizeBannedTerms(text: string): string {
  if (!text || typeof text !== "string") return "";
  let cleaned = text
    .replace(/\bpower\s+rankings?\s+elo\b/gi, "Power Rankings")
    .replace(/\brating\s+elo\b/gi, "índice de rendimiento")
    .replace(/\bpuntaje\s+elo\b/gi, "índice de rendimiento")
    .replace(/\bmodelo\s+elo\b/gi, "modelo de probabilidades")
    .replace(/\belo\b/gi, "índice de fuerza")
    .replace(/\bsabermetr[íi]a\b/gi, "analítica avanzada")
    .replace(/\bsaberm[ée]tric(o|a)(s)?\b/gi, (_m, gender: string, plural?: string) =>
      `analític${gender.toLowerCase()}${plural ? "s" : ""}`
    )
    .replace(/\bexit\s*velocity\b/gi, "contacto sólido")
    .replace(/\blaunch\s*angle\b/gi, "trayectoria del batazo")
    .replace(/\bbarrels?\b/gi, "batazos de calidad")
    .replace(/\bsprint\s*speed\b/gi, "velocidad en bases")
    .replace(/\bvelocidad\s+de\s+salida\b/gi, "contacto sólido")
    .replace(/\b[áa]ngulo\s+de\s+salida\b/gi, "trayectoria del batazo");

  cleaned = cleaned.replace(/[ \t]{2,}/g, " ").trim();
  return cleaned;
}

export function enforceTweetLimit(text: string, maxLen = MAX_TWEET_CHARS): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLen) return normalized;
  const slice = normalized.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const cutoff = lastSpace >= Math.floor(maxLen * 0.65) ? slice.slice(0, lastSpace) : slice;
  return `${cutoff.trimEnd()}…`;
}

export function deriveContextSummary(snapshot: LvbpContextSnapshot): XInsightsContextSummary {
  const headline = snapshot.lastGame?.headline
    ? sanitizeBannedTerms(snapshot.lastGame.headline)
    : "Sin juegos finalizados registrados en la temporada";

  return {
    leonesRecord: snapshot.leonesSummary?.record || "0-0",
    leonesPosition: Number(snapshot.leonesSummary?.position || 0),
    streak: sanitizeBannedTerms(snapshot.leonesSummary?.streak || "-"),
    lastGameHeadline: headline,
  };
}

export function compactSnapshotForPrompt(
  snapshot: LvbpContextSnapshot
): Record<string, unknown> {
  const batting = snapshot.collectiveComparison?.batting || [];
  const pitching = snapshot.collectiveComparison?.pitching || [];
  const keepTopAndLeones = <T extends { isLeones: boolean }>(rows: T[], limit = 3): T[] => {
    const top = rows.slice(0, limit);
    const leones = rows.find((r) => r.isLeones);
    if (leones && !top.some((r) => r.isLeones)) {
      return [...top, leones];
    }
    return top;
  };

  return {
    season: snapshot.season,
    seasonLabel: snapshot.seasonLabel,
    leonesSummary: snapshot.leonesSummary,
    lastGame: snapshot.lastGame,
    recentTrends: (snapshot.recentTrends || []).slice(0, 5),
    teamLeaders: snapshot.teamLeaders,
    headToHead: snapshot.headToHead,
    streaks: snapshot.streaks,
    wpaLeaders: (snapshot.wpaLeaders || []).slice(0, 5),
    leagueStandings: snapshot.leagueStandings,
    collectiveComparison: {
      leonesRanks: snapshot.collectiveComparison?.leonesRanks,
      batting: keepTopAndLeones(batting, 3),
      pitching: keepTopAndLeones(pitching, 3),
    },
  };
}

const FOCUS_DIRECTIVES: Record<XInsightFocus, string> = {
  auto: "Selecciona automáticamente los 3 o 4 ángulos de mayor impacto noticioso y estadístico según los datos verificados (combinando resultado reciente, rachas, comparativa colectiva LVBP y debate).",
  postgame:
    "Prioriza el análisis postgame del último compromiso de Leones del Caracas: figura del juego (WPA/Clutch), punto de quiebre, desempeño de abridores vs relevo y efecto inmediato en la tabla de posiciones.",
  tendencia:
    "Enfócate en tendencias verificadas y comparativas colectivas en la LVBP: rachas activas de bateadores/lanzadores, splits (local/visitante, día/noche, juegos por 1 carrera) y ranking de Caracas frente a los otros 7 equipos.",
  debate:
    "Diseña ángulos que disparen conversación genuina entre caraquistas y fanáticos de la LVBP, respaldados por cifras reales. Incluye pollOptions concretas (2 a 4 opciones cortas) y preguntas directas de debate.",
  hilo:
    "Incluye al menos un borrador en formato 'thread' de 3 a 4 tuits conectados con narrativa progresiva (gancho inicial, desarrollo con cifras clave de Leones y la liga, cierre con llamado a la acción), además de borradores complementarios.",
};

export function buildXInsightsPrompt(
  snapshot: LvbpContextSnapshot,
  focus: XInsightFocus = "auto",
  manualContext?: string
): string {
  const safeFocus: XInsightFocus = isValidXInsightFocus(focus) ? focus : "auto";
  const safeManualContext = sanitizeManualContext(manualContext);
  const verifiedPayload = JSON.stringify(compactSnapshotForPrompt(snapshot));

  return [
    `<role>`,
    `Eres el estratega editorial y analista de béisbol venezolano de RepubliCaraquista (@RepubCaraquista) en X (Twitter).`,
    `Tu misión es redactar 3 o 4 borradores de publicaciones de alto engagement en español deportivo venezolano auténtico, directo, apasionado y rigurosamente respaldado por datos.`,
    `</role>`,
    `<constraints>`,
    `1. El estadio sede oficial de Leones del Caracas es el Estadio Monumental Simón Bolívar (Caracas). Nunca menciones otro estadio como sede de Leones.`,
    `2. PROHIBIDO inventar números, récords, fechas, nombres de peloteros o estadísticas que no aparezcan exactamente en <verified_data>.`,
    `3. PROHIBIDO mencionar términos de Statcast o Hawk-Eye (Exit Velocity, Launch Angle, Barrels, Sprint Speed, velocidad de salida, ángulo de salida). La LVBP no usa esa tecnología.`,
    `4. PROHIBIDO usar las palabras "ELO", "elo", "sabermétrico", "sabermétrica", "sabermétricos", "sabermétricas" o "sabermetría". Usa términos naturales de béisbol y analítica avanzada ("rendimiento", "impacto en victorias", "ranking de fuerza", "estadísticas avanzadas").`,
    `5. Cada elemento dentro de tweets[] debe tener MÁXIMO 280 caracteres (incluyendo espacios, emojis y hashtags).`,
    `6. Cada borrador debe incluir: id, angleLabel, format ("single" o "thread"), tweets (1 tuit para "single"; 3-4 tuits para "thread"), backingFact (dato exacto tomado de <verified_data>), engagementHook (CTA de respuesta o debate), pollOptions (opcional, 2 a 4 opciones cortas cuando aporte valor) y cardSuggestion (kicker, headline, primaryStatValue, primaryStatLabel, comparisonText, sourceFooter = "${DEFAULT_SOURCE_FOOTER}").`,
    `7. Responde ÚNICAMENTE con JSON válido siguiendo el esquema solicitado, sin texto fuera del JSON.`,
    `</constraints>`,
    `<focus_directive>`,
    `Enfoque solicitado: ${safeFocus}.`,
    FOCUS_DIRECTIVES[safeFocus],
    `</focus_directive>`,
    `<verified_data>`,
    verifiedPayload,
    `</verified_data>`,
    `<manual_context>`,
    safeManualContext || "Sin contexto manual adicional.",
    `</manual_context>`,
  ].join("\n");
}

function stripMarkdownFences(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }
  return trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function tryParseJsonObject(text: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // intentar siguientes estrategias
  }
  return null;
}

function escapeRawControlCharsInJsonStrings(input: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
      } else if (ch === "\\") {
        out += ch;
        escaped = true;
      } else if (ch === '"') {
        out += ch;
        inString = false;
      } else if (ch === "\n") {
        out += "\\n";
      } else if (ch === "\r") {
        out += "\\r";
      } else if (ch === "\t") {
        out += "\\t";
      } else if (ch.charCodeAt(0) < 0x20) {
        out += " ";
      } else {
        out += ch;
      }
    } else {
      if (ch === '"') {
        inString = true;
      }
      out += ch;
    }
  }
  return out;
}

function salvageTruncatedDraftsPayload(stripped: string): Record<string, unknown> | null {
  const draftsKeyMatch = stripped.match(/"drafts"\s*:\s*\[/);
  if (!draftsKeyMatch || draftsKeyMatch.index === undefined) return null;

  const arrayStart = draftsKeyMatch.index + draftsKeyMatch[0].length;
  const completedDrafts: Record<string, unknown>[] = [];
  let inString = false;
  let escaped = false;
  let depth = 0;
  let objStart = -1;

  for (let i = arrayStart; i < stripped.length; i++) {
    const ch = stripped[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      if (depth === 0) objStart = i;
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0 && objStart >= 0) {
        const rawObj = stripped.slice(objStart, i + 1);
        const parsed =
          tryParseJsonObject(rawObj) ??
          tryParseJsonObject(escapeRawControlCharsInJsonStrings(rawObj));
        if (parsed) completedDrafts.push(parsed);
        objStart = -1;
      }
    } else if (ch === "]" && depth === 0) {
      break;
    }
  }

  if (completedDrafts.length === 0) return null;

  let contextSummary: Record<string, unknown> | undefined;
  const ctxMatch = stripped.match(/"contextSummary"\s*:\s*(\{[\s\S]*?\})\s*,/);
  if (ctxMatch && ctxMatch[1]) {
    contextSummary = tryParseJsonObject(ctxMatch[1]) ?? undefined;
  }

  return {
    ...(contextSummary ? { contextSummary } : {}),
    drafts: completedDrafts,
  };
}

function parseJsonSafely(
  rawText: string,
  debugMeta?: { finishReason?: string; chars?: number }
): Record<string, unknown> {
  const stripped = stripMarkdownFences(rawText);

  const direct = tryParseJsonObject(stripped);
  if (direct) return direct;

  const firstBrace = stripped.indexOf("{");
  const lastBrace = stripped.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    const candidate = stripped.slice(firstBrace, lastBrace + 1);
    const extracted = tryParseJsonObject(candidate);
    if (extracted) return extracted;

    const repaired = escapeRawControlCharsInJsonStrings(candidate).replace(/,\s*([}\]])/g, "$1");
    const parsedRepaired = tryParseJsonObject(repaired);
    if (parsedRepaired) return parsedRepaired;
  }

  const salvaged = salvageTruncatedDraftsPayload(stripped);
  if (salvaged) return salvaged;

  const metaParts: string[] = [];
  if (debugMeta?.finishReason) metaParts.push(`fin: ${debugMeta.finishReason}`);
  if (typeof debugMeta?.chars === "number") metaParts.push(`${debugMeta.chars} chars`);
  const suffix = metaParts.length ? ` (${metaParts.join(", ")})` : "";

  throw new XInsightsError(
    "INVALID_RESPONSE",
    `La respuesta de Gemini no contiene un JSON válido${suffix}.`,
    502
  );
}

function asNonEmptyString(val: unknown, fallback: string): string {
  if (typeof val !== "string") return fallback;
  const cleaned = sanitizeBannedTerms(val);
  return cleaned || fallback;
}

function normalizeCardSuggestion(
  rawCard: unknown,
  snapshot: LvbpContextSnapshot,
  backingFact: string
): XInsightCardVisualData {
  const obj =
    rawCard && typeof rawCard === "object" && !Array.isArray(rawCard)
      ? (rawCard as Record<string, unknown>)
      : {};

  return {
    kicker: asNonEmptyString(obj.kicker, `LVBP ${snapshot.seasonLabel}`),
    headline: asNonEmptyString(obj.headline, "Pulso de Leones del Caracas"),
    primaryStatValue: asNonEmptyString(
      obj.primaryStatValue,
      snapshot.leonesSummary?.record || "0-0"
    ),
    primaryStatLabel: asNonEmptyString(obj.primaryStatLabel, "Récord Temporada Regular"),
    comparisonText: asNonEmptyString(obj.comparisonText, backingFact),
    sourceFooter: asNonEmptyString(obj.sourceFooter, DEFAULT_SOURCE_FOOTER),
  };
}

export function normalizeXInsightsResponse(
  rawText: string,
  snapshot: LvbpContextSnapshot,
  focus: XInsightFocus,
  model: string,
  cached: boolean,
  debugMeta?: { finishReason?: string; chars?: number }
): XInsightsResponseData {
  const parsed = parseJsonSafely(rawText, debugMeta);
  const fallbackSummary = deriveContextSummary(snapshot);

  const rawSummary =
    parsed.contextSummary &&
    typeof parsed.contextSummary === "object" &&
    !Array.isArray(parsed.contextSummary)
      ? (parsed.contextSummary as Record<string, unknown>)
      : {};

  const parsedPos = Number(rawSummary.leonesPosition);
  const contextSummary: XInsightsContextSummary = {
    leonesRecord: asNonEmptyString(rawSummary.leonesRecord, fallbackSummary.leonesRecord),
    leonesPosition:
      Number.isFinite(parsedPos) && parsedPos >= 0
        ? Math.trunc(parsedPos)
        : fallbackSummary.leonesPosition,
    streak: asNonEmptyString(rawSummary.streak, fallbackSummary.streak),
    lastGameHeadline: asNonEmptyString(
      rawSummary.lastGameHeadline,
      fallbackSummary.lastGameHeadline
    ),
  };

  const rawDrafts = Array.isArray(parsed.drafts) ? parsed.drafts : [];
  if (rawDrafts.length === 0) {
    throw new XInsightsError(
      "INVALID_RESPONSE",
      "Gemini no devolvió borradores válidos para X.",
      502
    );
  }

  const drafts: XInsightDraft[] = rawDrafts.slice(0, 4).map((item, idx) => {
    const raw =
      item && typeof item === "object" && !Array.isArray(item)
        ? (item as Record<string, unknown>)
        : {};

    const backingFact = asNonEmptyString(
      raw.backingFact,
      `Récord de Leones: ${fallbackSummary.leonesRecord} | Racha: ${fallbackSummary.streak}`
    );
    const engagementHook = asNonEmptyString(
      raw.engagementHook,
      "¿Qué ajuste necesita el Caracas para el próximo compromiso?"
    );

    const rawTweets = Array.isArray(raw.tweets) ? raw.tweets : [];
    const sanitizedTweets = rawTweets
      .filter((t): t is string => typeof t === "string")
      .map((t) => enforceTweetLimit(sanitizeBannedTerms(t), MAX_TWEET_CHARS))
      .filter((t) => t.length > 0);

    const tweets =
      sanitizedTweets.length > 0
        ? sanitizedTweets
        : [enforceTweetLimit(`${backingFact} ${engagementHook}`, MAX_TWEET_CHARS)];

    const format: "single" | "thread" =
      raw.format === "thread" || tweets.length > 1 ? "thread" : "single";

    const rawPolls = Array.isArray(raw.pollOptions) ? raw.pollOptions : [];
    const pollOptions = rawPolls
      .filter((p): p is string => typeof p === "string")
      .map((p) => sanitizeBannedTerms(p).slice(0, 25).trim())
      .filter((p) => p.length > 0)
      .slice(0, 4);

    return {
      id: asNonEmptyString(raw.id, `draft-${idx + 1}`),
      angleLabel: asNonEmptyString(raw.angleLabel, `Ángulo ${idx + 1}`),
      format,
      tweets,
      backingFact,
      engagementHook,
      ...(pollOptions.length >= 2 ? { pollOptions } : {}),
      cardSuggestion: normalizeCardSuggestion(raw.cardSuggestion, snapshot, backingFact),
    };
  });

  return {
    season: snapshot.season,
    model,
    generatedAt: new Date().toISOString(),
    focus,
    cached,
    contextSummary,
    drafts,
  };
}

export function buildGeminiGenerationConfig(
  model: string,
  includeThinkingConfig: boolean,
  thinkingLevelOverride?: "minimal" | "low"
): Record<string, unknown> {
  const baseConfig: Record<string, unknown> = {
    temperature: 0.75,
    maxOutputTokens: 16384,
    responseMimeType: "application/json",
    responseSchema: GEMINI_RESPONSE_SCHEMA,
  };

  if (!includeThinkingConfig) {
    return baseConfig;
  }

  const normalized = model.toLowerCase();
  if (normalized.startsWith("gemini-3")) {
    baseConfig.thinkingConfig = { thinkingLevel: thinkingLevelOverride ?? "minimal" };
  } else if (normalized.startsWith("gemini-2.5")) {
    baseConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  return baseConfig;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function constantTimeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function base64UrlToUtf8(base64Url: string): string {
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

/**
 * Verifica la firma HMAC-SHA256 y vigencia de un token generado por `createSignedSnapshotToken`
 * usando exclusivamente Web Crypto API (`crypto.subtle`) y `TextDecoder` (100% Edge-compatible).
 */
export async function verifySignedSnapshotTokenWebCrypto(
  token: unknown,
  secret: string
): Promise<LvbpContextSnapshot | null> {
  if (!secret || !token || typeof token !== "object" || Array.isArray(token)) {
    return null;
  }

  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    return null;
  }

  const obj = token as Record<string, unknown>;
  const payload = typeof obj.payload === "string" ? obj.payload : "";
  const sig = typeof obj.sig === "string" ? obj.sig : "";
  const expiresAt = typeof obj.expiresAt === "number" ? obj.expiresAt : 0;

  if (!payload || !sig || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    return null;
  }

  try {
    const encoder = new TextEncoder();
    const key = await subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const signatureBuffer = await subtle.sign(
      "HMAC",
      key,
      encoder.encode(`${expiresAt}.${payload}`)
    );
    const expectedSig = bytesToBase64Url(new Uint8Array(signatureBuffer));

    const actualBytes = encoder.encode(sig);
    const expectedBytes = encoder.encode(expectedSig);
    if (!constantTimeEqualBytes(actualBytes, expectedBytes)) {
      return null;
    }

    const decodedJson = base64UrlToUtf8(payload);
    const parsed = JSON.parse(decodedJson);
    if (parsed && typeof parsed === "object" && typeof parsed.season === "number") {
      return parsed as LvbpContextSnapshot;
    }
  } catch {
    return null;
  }

  return null;
}

export interface GeminiSseParsedLine {
  textDelta: string;
  finishReason?: string;
  errorMessage?: string;
}

interface GeminiSseCandidatePart {
  text?: string;
  thought?: boolean;
}

interface GeminiSseChunk {
  candidates?: Array<{
    content?: {
      parts?: GeminiSseCandidatePart[];
    };
    finishReason?: string;
  }>;
  error?: {
    message?: string;
  };
}

/**
 * Parsea una línea `data: ...` proveniente del endpoint `streamGenerateContent?alt=sse` de Gemini.
 */
export function parseGeminiSseDataLine(line: string): GeminiSseParsedLine | null {
  if (!line || typeof line !== "string") return null;
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith(":")) return null;
  if (!trimmed.startsWith("data:")) return null;

  const rawPayload = trimmed.slice(5).trim();
  if (!rawPayload || rawPayload === "[DONE]") return null;

  let parsed: GeminiSseChunk;
  try {
    parsed = JSON.parse(rawPayload) as GeminiSseChunk;
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object") return null;

  if (parsed.error && typeof parsed.error.message === "string" && parsed.error.message.trim()) {
    return {
      textDelta: "",
      errorMessage: parsed.error.message.trim(),
    };
  }

  const candidate = parsed.candidates?.[0];
  const parts = candidate?.content?.parts;
  const textDelta = Array.isArray(parts)
    ? parts
        .filter((p) => p?.thought !== true)
        .map((p) => (typeof p?.text === "string" ? p.text : ""))
        .join("")
    : "";

  const finishReason =
    typeof candidate?.finishReason === "string" && candidate.finishReason.trim()
      ? candidate.finishReason.trim()
      : undefined;

  if (!textDelta && !finishReason) {
    return null;
  }

  return {
    textDelta,
    ...(finishReason ? { finishReason } : {}),
  };
}
