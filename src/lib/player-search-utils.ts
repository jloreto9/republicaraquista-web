export interface PlayerSearchFields {
  name: string;
  teamAbbr?: string;
  teamName?: string;
  subtitle?: string;
  role?: "batter" | "pitcher";
  isLeones?: boolean;
}

const BATTER_ROLE_TOKENS = new Set([
  "bateador",
  "bateadores",
  "batter",
  "batters",
  "batea",
  "bateo",
  "hitter",
  "hitters",
]);

const PITCHER_ROLE_TOKENS = new Set([
  "lanzador",
  "lanzadores",
  "pitcher",
  "pitchers",
  "lanza",
  "pitcheo",
  "relevista",
  "abridor",
]);

const LVBP_TEAM_ABBR_TOKENS = new Set([
  "car",
  "mag",
  "lag",
  "ara",
  "lar",
  "zul",
  "anz",
  "mar",
]);

/**
 * Normaliza texto para búsqueda insensible a acentos, mayúsculas y puntuación.
 */
export function normalizeSearchText(value: string): string {
  return (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[¿?¡!.,;:()"'`\-/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Divide un texto normalizado en tokens no vacíos.
 */
export function tokenizeSearch(value: string): string[] {
  const norm = normalizeSearchText(value);
  return norm ? norm.split(" ").filter(Boolean) : [];
}

/**
 * Comprueba en O(min(lenA, lenB)) si la distancia Damerau-Levenshtein
 * entre dos palabras es <= 1 (sustitución, inserción, borrado o transposición adyacente).
 */
export function editDistanceLeq1(a: string, b: string): boolean {
  if (a === b) return true;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > 1) return false;
  if (lenA === 0 || lenB === 0) return true;

  if (lenA === lenB) {
    let diff = 0;
    for (let i = 0; i < lenA; i += 1) {
      if (a[i] === b[i]) continue;
      if (
        diff === 0 &&
        i + 1 < lenA &&
        a[i] === b[i + 1] &&
        a[i + 1] === b[i]
      ) {
        diff += 1;
        i += 1;
      } else {
        diff += 1;
        if (diff > 1) return false;
      }
    }
    return diff <= 1;
  }

  // Asegurar `shorter` más corto por exactamente 1 carácter
  const shorter = lenA < lenB ? a : b;
  const longer = lenA < lenB ? b : a;
  let i = 0;
  let j = 0;
  let skipped = false;
  while (i < shorter.length && j < longer.length) {
    if (shorter[i] === longer[j]) {
      i += 1;
      j += 1;
    } else if (!skipped) {
      skipped = true;
      j += 1;
    } else {
      return false;
    }
  }
  return true;
}

function matchesRoleToken(token: string, role?: "batter" | "pitcher"): boolean {
  if (!role) return false;
  if (role === "batter" && BATTER_ROLE_TOKENS.has(token)) return true;
  if (role === "pitcher" && PITCHER_ROLE_TOKENS.has(token)) return true;
  return false;
}

/**
 * Calcula puntaje determinístico de coincidencia de un jugador contra una consulta.
 * Devuelve 0 si algún token de `query` no coincide en ningún campo buscable.
 */
export function scorePlayerMatch(
  query: string,
  fields: PlayerSearchFields
): number {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return 0;

  const queryTokens = normQuery.split(" ").filter(Boolean);
  if (queryTokens.length === 0) return 0;

  const normName = normalizeSearchText(fields.name || "");
  const nameTokens = normName ? normName.split(" ").filter(Boolean) : [];
  const normTeamAbbr = normalizeSearchText(fields.teamAbbr || "");
  const normTeamName = normalizeSearchText(fields.teamName || "");
  const normSubtitle = normalizeSearchText(fields.subtitle || "");
  const extraTokens = [
    ...(normTeamAbbr ? normTeamAbbr.split(" ") : []),
    ...(normTeamName ? normTeamName.split(" ") : []),
    ...(normSubtitle ? normSubtitle.split(" ") : []),
  ].filter(Boolean);

  let score = 0;

  if (normName && normName === normQuery) {
    score += 120;
  } else if (normName && normName.startsWith(normQuery)) {
    score += 75;
  }

  for (const token of queryTokens) {
    let tokenMatched = false;

    if (nameTokens.some((nt) => nt.startsWith(token))) {
      score += 35;
      tokenMatched = true;
    } else if (normName && normName.includes(token)) {
      score += 18;
      tokenMatched = true;
    } else if (
      token.length >= 4 &&
      nameTokens.some((nt) => nt.length >= 4 && editDistanceLeq1(token, nt))
    ) {
      score += 10;
      tokenMatched = true;
    } else if (
      LVBP_TEAM_ABBR_TOKENS.has(token)
        ? normTeamAbbr === token
        : (normTeamAbbr && normTeamAbbr === token) ||
          extraTokens.some((et) => et.startsWith(token)) ||
          (normTeamName && token.length >= 3 && normTeamName.includes(token)) ||
          (normSubtitle && token.length >= 3 && normSubtitle.includes(token)) ||
          matchesRoleToken(token, fields.role)
    ) {
      score += 12;
      tokenMatched = true;
    }

    if (!tokenMatched) {
      return 0;
    }
  }

  if (fields.isLeones) {
    score += 8;
  }

  return score;
}

/**
 * Filtra y ordena una lista de jugadores por relevancia, preservando
 * el orden original ante empates o cuando `query` está vacío.
 */
export function filterAndRankPlayers<T>(
  items: readonly T[],
  query: string,
  getFields: (item: T) => PlayerSearchFields,
  limit: number
): T[] {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) {
    return items.slice(0, limit);
  }

  const ranked: Array<{ item: T; score: number; index: number }> = [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const score = scorePlayerMatch(normQuery, getFields(item));
    if (score > 0) {
      ranked.push({ item, score, index: i });
    }
  }

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.index - b.index;
  });

  return ranked.slice(0, limit).map((entry) => entry.item);
}
