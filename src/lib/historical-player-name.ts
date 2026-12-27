export interface HistoricalPlayerNameInput {
  full_name?: string | null;
  player_id?: string | null;
  extra?: Record<string, unknown> | null;
}

const SURNAME_CONNECTORS = new Set([
  "de",
  "del",
  "la",
  "las",
  "los",
  "san",
  "saint",
  "st",
  "van",
  "von",
  "mc",
  "mac",
]);

const COMPOUND_SURNAME_HEADS = new Set([
  "de",
  "del",
  "la",
  "san",
  "saint",
  "st",
  "van",
  "von",
]);

const NAME_SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv"]);

const SLUG_RE = /^([a-z]{4})([a-z]{1,3})\d{3}$/i;

function foldAscii(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function asciiLetters(value: string): string {
  return foldAscii(value).replace(/[^a-z]/g, "");
}

function isSuffixToken(token: string): boolean {
  return NAME_SUFFIXES.has(asciiLetters(token));
}

function splitTrailingSuffix(tokens: string[]): { core: string[]; suffix: string } {
  const core = [...tokens];
  const suffixParts: string[] = [];
  while (core.length > 1 && isSuffixToken(core[core.length - 1])) {
    suffixParts.unshift(core.pop()!);
  }
  return { core, suffix: suffixParts.join(" ") };
}

function surnameMatches(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 3 && b.length >= 3 && a.slice(0, 3) === b.slice(0, 3)) return true;
  return false;
}

function isCompatibleChadwickName(
  fullName: string,
  playerId: string,
  chadwickName: string
): boolean {
  const cleanFull = fullName.trim();
  const cleanId = playerId.trim();
  if (!cleanFull || cleanFull.toLowerCase() === cleanId.toLowerCase()) {
    return true;
  }

  const fullTokens = cleanFull.split(/\s+/).filter(Boolean);
  const chTokens = chadwickName.trim().split(/\s+/).filter(Boolean);
  if (chTokens.length === 0) return false;

  const { core: fullCore } = splitTrailingSuffix(fullTokens);
  const { core: chCore } = splitTrailingSuffix(chTokens);
  if (chCore.length === 0) return false;

  const chLastLetters = asciiLetters(chCore[chCore.length - 1]);
  const chLastJoined =
    chCore.length >= 2 && SURNAME_CONNECTORS.has(asciiLetters(chCore[chCore.length - 2]))
      ? asciiLetters(chCore[chCore.length - 2]) + chLastLetters
      : chLastLetters;

  const slugMatch = cleanId.match(SLUG_RE);
  const pidLast4 = slugMatch ? slugMatch[1].toLowerCase() : "";
  const pidFirst = slugMatch ? slugMatch[2].toLowerCase() : "";

  let hasSurnameMatch = false;
  for (let i = 0; i < fullCore.length; i += 1) {
    const tLetters = asciiLetters(fullCore[i]);
    if (surnameMatches(tLetters, chLastLetters) || surnameMatches(tLetters, chLastJoined)) {
      hasSurnameMatch = true;
      break;
    }
    if (i > 0 && SURNAME_CONNECTORS.has(asciiLetters(fullCore[i - 1]))) {
      const joined = asciiLetters(fullCore[i - 1]) + tLetters;
      if (surnameMatches(joined, chLastLetters) || surnameMatches(joined, chLastJoined)) {
        hasSurnameMatch = true;
        break;
      }
    }
  }
  if (!hasSurnameMatch && pidLast4) {
    hasSurnameMatch =
      chLastLetters.startsWith(pidLast4) ||
      chLastJoined.startsWith(pidLast4) ||
      (chLastLetters.length >= 3 && pidLast4.startsWith(chLastLetters.slice(0, 3)));
  }
  if (!hasSurnameMatch) return false;

  // Guard anti-falso-match (ej. garclui002 "Luis Garcia" vs "Lino Garcia",
  // garcang001 "Angel Garcia" vs "Miguel Garcia").
  if (fullCore.length === 2 && chCore.length === 2 && slugMatch && pidFirst) {
    const fullFirst = asciiLetters(fullCore[0]);
    const chFirst = asciiLetters(chCore[0]);
    if (fullFirst && chFirst && fullFirst !== chFirst) {
      const prefix = pidFirst.slice(0, Math.min(2, pidFirst.length));
      const fullMatchesPid = fullFirst.startsWith(prefix);
      const chMatchesPid = chFirst.startsWith(prefix);
      if (fullMatchesPid && !chMatchesPid) {
        return false;
      }
    }
  }

  return true;
}

export function normalizeNameComparison(value: string | null | undefined): string {
  return foldAscii((value || "").trim()).replace(/\s+/g, " ");
}

/**
 * Formatea el nombre visible de un jugador del archivo histórico LVBP.
 * 1. Prefiere `extra.canonical_name_chadwick` si es compatible con `full_name`/`player_id`.
 * 2. Si no existe o no aplica, usa el slug `player_id` (<last4><first><nnn>) para
 *    distinguir correctamente apellidos paternos/compuestos hispanos.
 * 3. Ante cualquier ambigüedad devuelve `full_name` íntegro (nunca corta ciegamente tokens[0]+tokens[2]).
 */
export function formatHistoricalPlayerName(input: HistoricalPlayerNameInput): string {
  const raw = (input.full_name || "").trim().replace(/\s+/g, " ");
  const playerId = (input.player_id || "").trim();
  const chadwickRaw = input.extra?.canonical_name_chadwick;
  const chadwickName =
    typeof chadwickRaw === "string" ? chadwickRaw.trim().replace(/\s+/g, " ") : "";

  if (chadwickName && isCompatibleChadwickName(raw, playerId, chadwickName)) {
    return chadwickName;
  }

  if (!raw) return playerId;

  const tokens = raw.split(" ").filter(Boolean);
  if (tokens.length <= 2) return raw;

  const { core, suffix } = splitTrailingSuffix(tokens);
  if (core.length <= 2) return raw;

  const slugMatch = playerId.match(SLUG_RE);
  if (!slugMatch) return raw;

  const pidLast4 = slugMatch[1].toLowerCase();
  const pidFirst = slugMatch[2].toLowerCase();

  let matchedIdx = -1;
  let joinedWithPrev = false;

  for (let i = 1; i < core.length; i += 1) {
    const tLetters = asciiLetters(core[i]);
    if (i >= 2 && SURNAME_CONNECTORS.has(asciiLetters(core[i - 1]))) {
      const joined = asciiLetters(core[i - 1]) + tLetters;
      if (joined.startsWith(pidLast4)) {
        matchedIdx = i;
        joinedWithPrev = true;
        break;
      }
    }
    if (tLetters.startsWith(pidLast4)) {
      matchedIdx = i;
      joinedWithPrev = false;
      break;
    }
  }

  if (matchedIdx < 1) return raw;

  let surnameStart = matchedIdx;
  if (joinedWithPrev || (surnameStart >= 2 && SURNAME_CONNECTORS.has(asciiLetters(core[surnameStart - 1])))) {
    surnameStart -= 1;
  }
  while (surnameStart >= 2 && SURNAME_CONNECTORS.has(asciiLetters(core[surnameStart - 1]))) {
    surnameStart -= 1;
  }
  if (surnameStart < 1) return raw;

  let surnameEnd = matchedIdx;
  if (
    surnameEnd === surnameStart &&
    surnameEnd + 1 < core.length &&
    COMPOUND_SURNAME_HEADS.has(asciiLetters(core[surnameEnd]))
  ) {
    surnameEnd += 1;
  }

  const givenTokens = core.slice(0, surnameStart);
  const surnameTokens = core.slice(surnameStart, surnameEnd + 1);

  let firstName = givenTokens[0];
  if (pidFirst) {
    const matchedGiven = givenTokens.find((tok) => asciiLetters(tok).startsWith(pidFirst));
    if (matchedGiven) {
      firstName = matchedGiven;
    }
  }

  const parts = [firstName, ...surnameTokens];
  if (suffix) parts.push(suffix);
  return parts.join(" ");
}
