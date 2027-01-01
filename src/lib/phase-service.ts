import {
  LeonesStatsPhase,
  LEONES_STATS_PHASES,
} from "@/types/leones-stats";
import { getCanonicalPlayedGames } from "./supabase";
import { ACTIVE_SEASON } from "./constants";

const PHASE_PRIORITY_ORDER: ReadonlyArray<LeonesStatsPhase> = [
  "final",
  "round_robin",
  "wildcard_playin",
  "regular",
];

const MLB_TO_PHASE: Record<string, LeonesStatsPhase> = {
  R: "regular",
  REGULAR: "regular",
  D: "wildcard_playin",
  WILDCARD_PLAYIN: "wildcard_playin",
  L: "round_robin",
  ROUND_ROBIN: "round_robin",
  F: "final",
  FINAL: "final",
};

export function normalizePhaseParam(raw?: string | null): LeonesStatsPhase | "all" {
  if (!raw) return "regular";
  const trimmed = String(raw).trim();
  if (!trimmed) return "regular";
  if (trimmed.toLowerCase() === "all") return "all";
  return MLB_TO_PHASE[trimmed.toUpperCase()] ?? "regular";
}

export function phaseToMlbGameType(phase: LeonesStatsPhase | "all"): string {
  if (phase === "all") return "all";
  return LEONES_STATS_PHASES.find((p) => p.id === phase)?.mlbGameType ?? "R";
}

export function getPhaseLabel(phase: LeonesStatsPhase | "all"): string {
  if (phase === "all") return "Todas las fases";
  return (
    LEONES_STATS_PHASES.find((p) => p.id === phase)?.label ??
    "Temporada Regular"
  );
}

/**
 * Devuelve las fases donde la liga (o un equipo específico si se pasa `teamId`)
 * tiene al menos 1 juego finalizado. Si ninguna tiene juegos, devuelve `["regular"]`.
 */
export async function getAvailablePhases(
  season = ACTIVE_SEASON,
  teamId?: number
): Promise<LeonesStatsPhase[]> {
  try {
    const checks = await Promise.all(
      LEONES_STATS_PHASES.map(async (p) => {
        const games = await getCanonicalPlayedGames(season, {
          phase: p.id,
          teamId,
        });
        return { id: p.id, count: games?.length ?? 0 };
      })
    );
    const active = checks.filter((c) => c.count > 0).map((c) => c.id);
    return active.length > 0 ? active : ["regular"];
  } catch (err) {
    console.warn("Fallo verificando fases disponibles:", err);
    return ["regular"];
  }
}

/**
 * Resuelve la fase activa: respeta `requestedPhase` si está disponible;
 * de lo contrario elige automáticamente la fase más avanzada con juegos.
 */
export function resolveActivePhase(
  availablePhases: LeonesStatsPhase[],
  requestedPhase?: string | null
): LeonesStatsPhase {
  if (requestedPhase) {
    const normalized = normalizePhaseParam(requestedPhase);
    if (
      normalized !== "all" &&
      availablePhases.includes(normalized)
    ) {
      return normalized;
    }
  }
  for (const candidate of PHASE_PRIORITY_ORDER) {
    if (availablePhases.includes(candidate)) {
      return candidate;
    }
  }
  return "regular";
}
