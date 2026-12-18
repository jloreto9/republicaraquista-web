import { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/layout/header";
import { ProbabilidadesView } from "@/components/probabilidades/probabilidades-view";
import { getActiveSeason } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Probabilidades | REPUBLICARAQUISTAPP",
  description:
    "Probabilidades de victoria y carreras proyectadas para los partidos de la LVBP.",
};

export const dynamic = "force-dynamic";

export default async function ProbabilidadesPage() {
  const activeSeason = await getActiveSeason();

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <Header
        title="Probabilidades"
        subtitle="Probabilidad de victoria y carreras proyectadas"
        season={activeSeason}
      />

      <main className="flex-1 p-4 sm:p-6 space-y-5 sm:space-y-6 max-w-7xl w-full mx-auto">
        <Suspense
          fallback={
            <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center space-y-3">
              <div className="w-8 h-8 border-2 border-[#FDB827] border-t-transparent rounded-full animate-spin" />
              <span className="text-xs uppercase tracking-wider font-bold">
                Cargando la cartelera y las proyecciones…
              </span>
            </div>
          }
        >
          <ProbabilidadesView />
        </Suspense>
      </main>
    </div>
  );
}
