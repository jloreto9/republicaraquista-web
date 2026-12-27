import { Team } from "@/types/sports";

export const MLB_SPOT_BASE = "https://midfield.mlbstatic.com/v1/team";

import { hasLocalPlayerPhoto } from "./player-photos-data";

/**
 * Retorna la URL del Headshot del pelotero implementando la cascada canónica:
 * 1. Asset local optimizado (/assets/players/{id}.png) - Cero latencia, offline PWA y CORS-safe.
 * 2. Fallback oficial Cloudinary CDN de MLB (con CORS habilitado y silueta oficial limpia si falta).
 */
export function getPlayerHeadshotUrl(playerId: number | string): string {
  const cleanId = String(playerId).trim();
  if (!cleanId || cleanId === "0") {
    return "https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current/w_213,q_auto:best/v1/people/generic/headshot/67/current";
  }

  // Nivel 1: Si el archivo existe en los assets locales descargados de la app
  if (hasLocalPlayerPhoto(cleanId)) {
    return `/assets/players/${cleanId}.png`;
  }

  // Nivel 2: Fallback oficial MLB (200 OK garantizado, Access-Control-Allow-Origin: *, sin 403)
  return getMlbFallbackHeadshotUrl(cleanId);
}

/**
 * Retorna la URL oficial de MLB como fallback garantizado
 */
export function getMlbFallbackHeadshotUrl(playerId: number | string): string {
  const cleanId = String(playerId).trim();
  if (!cleanId || cleanId === "0") {
    return "https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current/w_213,q_auto:best/v1/people/generic/headshot/67/current";
  }
  return `https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current/w_213,q_auto:best/v1/people/${cleanId}/headshot/67/current`;
}

export const LVBP_TEAMS: Record<number, Team> = {
  695: {
    id: 695,
    name: "Leones del Caracas",
    abbreviation: "CAR",
    primaryColor: "#002D62",
    secondaryColor: "#FDB827",
    logoUrl: `${MLB_SPOT_BASE}/695/spots/120`,
  },
  696: {
    id: 696,
    name: "Navegantes del Magallanes",
    abbreviation: "MAG",
    primaryColor: "#003876",
    secondaryColor: "#FFC72C",
    logoUrl: `${MLB_SPOT_BASE}/696/spots/120`,
  },
  698: {
    id: 698,
    name: "Tiburones de La Guaira",
    abbreviation: "LAG",
    primaryColor: "#002B49",
    secondaryColor: "#D8252C",
    logoUrl: `${MLB_SPOT_BASE}/698/spots/120`,
  },
  699: {
    id: 699,
    name: "Tigres de Aragua",
    abbreviation: "ARA",
    primaryColor: "#0C2340",
    secondaryColor: "#E31837",
    logoUrl: `${MLB_SPOT_BASE}/699/spots/120`,
  },
  693: {
    id: 693,
    name: "Cardenales de Lara",
    abbreviation: "LAR",
    primaryColor: "#BA0C2F",
    secondaryColor: "#000000",
    logoUrl: `${MLB_SPOT_BASE}/693/spots/120`,
  },
  692: {
    id: 692,
    name: "Águilas del Zulia",
    abbreviation: "ZUL",
    primaryColor: "#E05A10",
    secondaryColor: "#000000",
    logoUrl: `${MLB_SPOT_BASE}/692/spots/120`,
  },
  694: {
    id: 694,
    name: "Caribes de Anzoátegui",
    abbreviation: "ANZ",
    primaryColor: "#002D62",
    secondaryColor: "#FF6720",
    logoUrl: `${MLB_SPOT_BASE}/694/spots/120`,
  },
  697: {
    id: 697,
    name: "Bravos de Margarita",
    abbreviation: "MAR",
    primaryColor: "#41748D",
    secondaryColor: "#000000",
    logoUrl: `${MLB_SPOT_BASE}/697/spots/120`,
  },
};

export const LVBP_TEAM_IDS = [695, 696, 698, 699, 693, 692, 694, 697];

// ID oficial de José Rondón en MLB Stats API / Supabase
export const JOSE_RONDON_ID = 602922;

// Temporada base de respaldo y re-exportación del servicio dinámico
export const ACTIVE_SEASON = 2026; // 2026-2027 (temporada activa oficial)
export { getActiveSeason, getAvailableSeasons, FALLBACK_SEASON } from "./season-service";

// Temporada entrante con calendario oficial publicado (inicia en octubre 2026)
export const UPCOMING_SEASON = 2026; // 2026-2027

// Temporadas con datos reales verificados en Supabase
export const AVAILABLE_SEASONS = [2026, 2025];

// Temporadas disponibles en el archivo histórico LVBP (1946 a 2026)
export const HISTORICAL_SEASONS: number[] = Array.from(
  { length: 2026 - 1946 + 1 },
  (_, idx) => 2026 - idx
);

export const HISTORICAL_SUPPORTED_PATHS = [
  "/standings",
  "/individuales",
  "/colectivas",
  "/jugadores",
  "/mas",
];

export function supportsHistoricalSeasons(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return HISTORICAL_SUPPORTED_PATHS.some((prefix) => pathname.startsWith(prefix));
}

export function resolveModernSeason(
  season: number | null | undefined,
  fallback: number = ACTIVE_SEASON
): number {
  if (typeof season === "number" && Number.isFinite(season) && AVAILABLE_SEASONS.includes(season)) {
    return season;
  }
  return AVAILABLE_SEASONS.includes(fallback) ? fallback : ACTIVE_SEASON;
}

export function resolveSeasonForPath(
  season: number | null | undefined,
  pathname: string | null | undefined,
  fallback: number = ACTIVE_SEASON
): number {
  const safeFallback = resolveModernSeason(fallback);
  if (supportsHistoricalSeasons(pathname)) {
    if (
      typeof season === "number" &&
      Number.isFinite(season) &&
      HISTORICAL_SEASONS.includes(season)
    ) {
      return season;
    }
    return safeFallback;
  }
  return resolveModernSeason(season, safeFallback);
}

export const SEASON_LABELS: Record<number, string> = {
  1946: "1946",
  2025: "2025-26",
  2026: "2026-27",
};

export function formatSeason(season: number): string {
  if (SEASON_LABELS[season]) return SEASON_LABELS[season];
  return `${season}-${(season + 1).toString().slice(-2)}`;
}

export const PHASE_NAMES: Record<string, string> = {
  regular: "Temporada Regular",
  round_robin: "Round Robin",
  final: "Serie Final",
  all: "Todas las Fases",
};

export function getTeam(teamId: number | string): Team {
  const id = typeof teamId === "string" ? parseInt(teamId, 10) : teamId;
  return (
    LVBP_TEAMS[id] || {
      id: id || 0,
      name: `Equipo ${id || ""}`,
      abbreviation: "LVBP",
      primaryColor: "#002D62",
      secondaryColor: "#FDB827",
      logoUrl: `${MLB_SPOT_BASE}/695/spots/120`,
    }
  );
}

export function getCurrentSeason(): number {
  return ACTIVE_SEASON;
}

// Exponente sabermétrico canónico para béisbol profesional (Pythagorean)
export const PYTHAGOREAN_EXPONENT = 1.83;

export function calculatePythagorean(runsFor: number, runsAgainst: number): number {
  if (runsFor === 0 && runsAgainst === 0) return 0.5;
  const rfExp = Math.pow(runsFor, PYTHAGOREAN_EXPONENT);
  const raExp = Math.pow(runsAgainst, PYTHAGOREAN_EXPONENT);
  const total = rfExp + raExp;
  return total > 0 ? rfExp / total : 0.5;
}

// Enlaces Oficiales de Suscripción para Calendario de Leones del Caracas
export const CALENDAR_FEED_URLS = {
  rawIcs:
    "https://raw.githubusercontent.com/jloreto9/calendario-republica-caraquista/main/calendario/calendario_republica_caraquista.ics",
  webcalIcs:
    "webcal://raw.githubusercontent.com/jloreto9/calendario-republica-caraquista/main/calendario/calendario_republica_caraquista.ics",
  googleCalendar:
    "https://calendar.google.com/calendar/render?cid=OTQyMjBjZTMxYWE0YTg3MDc1MWRhODFmZmY0NGUwYmExZDgxMWEyNWYxN2U5OTdhNDRiOTdiNzAwNTYwYmZmMkBncm91cC5jYWxlbmRhci5nb29nbGUuY29t",
};

export const MONTH_NAMES_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

