/**
 * Lista oficial de jugadores elegibles al Draft de Refuerzos LVBP 2026-2027.
 * IDs de equipos eliminados posibles (Capítulo VI §6.02.3):
 * - 694: Caribes de Anzoátegui
 * - 696: Navegantes del Magallanes (si pierde el Play-In)
 * - 697: Bravos de Margarita
 * - 698: Tiburones de La Guaira (si pierde el Play-In)
 *
 * Mientras `OFFICIAL_LIST_PUBLISHED` sea `false`, la aplicación infiere la
 * elegibilidad desde actividad reciente de la temporada y permite pegar listas
 * oficiales manualmente en cliente.
 */

export const OFFICIAL_LIST_PUBLISHED = false;

export const OFFICIAL_DRAFT_LIST_BY_TEAM: Record<number, string[]> = {
  694: [],
  696: [],
  697: [],
  698: [],
};

/**
 * Normaliza un nombre de jugador para comparación tolerante a acentos,
 * puntuación, mayúsculas y espacios extra.
 */
export function normalizeDraftPlayerName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Parsea un bloque de texto pegado (líneas, comas o punto y coma), remueve
 * viñetas o numeración inicial, normaliza, deduplica y descarta vacíos.
 */
export function parseOfficialListInput(rawText: string): string[] {
  if (!rawText) return [];

  const tokens = rawText.split(/[\r\n,;]+/);
  const seen = new Set<string>();
  const result: string[] = [];

  for (const token of tokens) {
    const cleaned = token.replace(/^\s*(?:[-*•·]+|\d+[.)\-:]?)\s*/, "").trim();
    const normalized = normalizeDraftPlayerName(cleaned);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }

  return result;
}

/**
 * Verifica si el nombre de un jugador coincide con algún elemento del conjunto
 * de nombres normalizados de la lista oficial.
 */
export function matchPlayerInOfficialList(
  playerName: string,
  normalizedNames: Set<string>
): boolean {
  if (!playerName || normalizedNames.size === 0) return false;
  const normalized = normalizeDraftPlayerName(playerName);
  return normalized.length > 0 && normalizedNames.has(normalized);
}
