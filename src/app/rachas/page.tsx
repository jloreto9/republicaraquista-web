import type { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { HotStreakView } from "@/components/hot-streak/hot-streak-view";
import {
  LVBP_TEAM_IDS,
  AVAILABLE_SEASONS,
  getActiveSeason,
} from "@/lib/constants";
import { getHotStreakDataset } from "@/lib/hot-streak-service";
import { getMetricsForMode } from "@/lib/hot-streak-engine";
import type {
  HotStreakMetricId,
  HotStreakMode,
  HotStreakSpanPreset,
} from "@/types/hot-streak";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Termómetro de Rachas | REPUBLICARAQUISTAPP",
  description:
    "Rendimiento juego a juego, mapa de calor, tendencias móviles y análisis de impacto en victorias y derrotas de la LVBP.",
};

interface RachasPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getParam(
  params: Record<string, string | string[] | undefined>,
  key: string
): string | undefined {
  const val = params[key];
  return Array.isArray(val) ? val[0] : val;
}

const VALID_SPANS: readonly HotStreakSpanPreset[] = [
  "last_7",
  "last_10",
  "last_15",
  "full_phase",
  "custom",
];

export default async function RachasPage({ searchParams }: RachasPageProps) {
  const sp = await searchParams;
  const activeSeason = await getActiveSeason();

  const rawTeam = Number(getParam(sp, "teamId"));
  const teamId = LVBP_TEAM_IDS.includes(rawTeam) ? rawTeam : 695;

  const rawSeason = Number(getParam(sp, "season"));
  const season = AVAILABLE_SEASONS.includes(rawSeason)
    ? rawSeason
    : activeSeason;

  const phase = getParam(sp, "phase");

  const rawMode = getParam(sp, "mode");
  const initialMode: HotStreakMode =
    rawMode === "pitching" ? "pitching" : "batting";

  const rawSpan = getParam(sp, "span") as HotStreakSpanPreset | undefined;
  const initialSpan: HotStreakSpanPreset =
    rawSpan && VALID_SPANS.includes(rawSpan) ? rawSpan : "last_10";

  const rawMetric = getParam(sp, "metric") as HotStreakMetricId | undefined;
  const validMetrics = getMetricsForMode(initialMode).map((m) => m.id);
  const initialMetric: HotStreakMetricId =
    rawMetric && validMetrics.includes(rawMetric)
      ? rawMetric
      : initialMode === "batting"
      ? "wrc_plus"
      : "fip";

  const initialDataset = await getHotStreakDataset({
    teamId,
    season,
    phase,
  });

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-[#070B19]">
      <Header
        title="Termómetro de Rachas"
        subtitle="Rendimiento juego a juego, tendencias móviles y contexto en victorias y derrotas"
        season={season}
      />
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
        <HotStreakView
          initialDataset={initialDataset}
          initialMode={initialMode}
          initialSpan={initialSpan}
          initialMetric={initialMetric}
        />
      </main>
    </div>
  );
}
