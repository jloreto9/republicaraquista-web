import { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { getCollectiveStats } from "@/lib/collective";
import { ColectivasView } from "@/components/colectivas/colectivas-view";
import { getActiveSeason } from "@/lib/constants";
import {
  getAvailablePhases,
  phaseToMlbGameType,
  resolveActivePhase,
} from "@/lib/phase-service";

export const metadata: Metadata = {
  title: "Estadísticas Colectivas (8 Equipos LVBP) — República Caraquista",
  description:
    "Comparativa completa de ofensiva, pitcheo y fildeo entre las 8 franquicias de la LVBP con tablas de líderes y gráficos comparativos.",
};

export const dynamic = "force-dynamic";

export default async function ColectivasPage({
  searchParams,
}: {
  searchParams?: Promise<{ phase?: string }>;
}) {
  const [activeSeason, resolvedParams] = await Promise.all([
    getActiveSeason(),
    searchParams ?? Promise.resolve({} as { phase?: string }),
  ]);
  const availablePhases = await getAvailablePhases(activeSeason);
  const initialPhase = phaseToMlbGameType(
    resolveActivePhase(availablePhases, resolvedParams?.phase)
  );
  const stats = await getCollectiveStats(activeSeason, initialPhase);

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <Header
        title="Estadísticas Colectivas"
        subtitle="Comparativa de los 8 Equipos • Bateo, Pitcheo y Fildeo LVBP"
        season={activeSeason}
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 max-w-[1800px] w-full mx-auto">
        <ColectivasView
          initialData={stats}
          season={activeSeason}
          initialPhase={initialPhase}
        />
      </main>
    </div>
  );
}
