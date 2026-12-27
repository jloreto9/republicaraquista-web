import type { Metadata } from "next";
import { MasHubView } from "@/components/layout/mas-hub-view";

export const metadata: Metadata = {
  title: "Más secciones | República Caraquista",
  description:
    "Acceso directo a jugadores, archivo histórico LVBP 1946–2026, calendario, roster, bullpen y análisis avanzado.",
};

export default function MasPage() {
  return <MasHubView />;
}
