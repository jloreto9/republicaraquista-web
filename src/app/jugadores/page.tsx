import { Suspense } from "react";
import { Metadata } from "next";
import { JugadoresHub } from "@/components/stats/jugadores-hub";
import { getActiveSeason, HISTORICAL_SEASONS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buscador de Jugadores | República Caraquista",
  description:
    "Perfil integral de jugadores de la LVBP: estadísticas multi-temporada, resumen defensivo, bitácora de juegos, splits avanzados y rendimiento por presión (LI).",
};

interface JugadoresPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function JugadoresPage({ searchParams }: JugadoresPageProps) {
  const [resolvedParams, activeSeason] = await Promise.all([
    searchParams,
    getActiveSeason(),
  ]);

  const seasonRaw =
    typeof resolvedParams.season === "string"
      ? parseInt(resolvedParams.season, 10)
      : NaN;
  const season =
    Number.isFinite(seasonRaw) && HISTORICAL_SEASONS.includes(seasonRaw)
      ? seasonRaw
      : activeSeason;

  const initialMode =
    resolvedParams.mode === "historical" || typeof resolvedParams.hid === "string"
      ? "historical"
      : "modern";
  const initialHistoricalId =
    typeof resolvedParams.hid === "string" ? resolvedParams.hid : undefined;

  const playerRaw =
    typeof resolvedParams.player === "string"
      ? parseInt(resolvedParams.player, 10)
      : NaN;
  const initialPlayerId =
    Number.isFinite(playerRaw) && playerRaw > 0 ? playerRaw : undefined;

  const initialType: "batter" | "pitcher" =
    resolvedParams.type === "pitcher" ? "pitcher" : "batter";

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <main className="flex-1 p-4 sm:p-5 xl:px-6 space-y-4 max-w-[1440px] w-full mx-auto">
        <h1 className="sr-only">Perfil de Jugadores LVBP</h1>
        <Suspense
          fallback={
            <div className="p-12 text-center text-[#9BAAD0] text-sm rounded-xl bg-[#11192E] border border-white/[0.07]">
              Cargando perfil de jugadores...
            </div>
          }
        >
          <JugadoresHub
            key={`${initialMode}-${initialHistoricalId ?? ""}-${initialPlayerId ?? ""}-${initialType}`}
            initialPlayerId={initialPlayerId}
            initialType={initialType}
            season={season}
            initialMode={initialMode}
            initialHistoricalId={initialHistoricalId}
          />
        </Suspense>
      </main>
    </div>
  );
}
