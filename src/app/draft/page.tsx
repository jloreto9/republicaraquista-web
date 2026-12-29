import type { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { DraftView } from "@/components/draft/draft-view";
import { getActiveSeason } from "@/lib/constants";
import { getDraftBootstrapData } from "@/lib/draft-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Draft de Refuerzos | REPUBLICARAQUISTAPP",
  description:
    "Análisis de adiciones y sustituciones, diagnóstico de rivales y simulador del Draft de Refuerzos del Round Robin LVBP 2026–2027 para Leones del Caracas.",
};

export default async function DraftPage() {
  const activeSeason = await getActiveSeason();
  const payload = await getDraftBootstrapData(activeSeason);

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-[#070B19]">
      <Header
        title="Draft de Refuerzos"
        subtitle="Round Robin 2026–2027 · Adiciones, sustituciones y análisis para Leones"
        season={activeSeason}
      />
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 max-w-[1600px] w-full mx-auto">
        <DraftView payload={payload} />
      </main>
    </div>
  );
}
