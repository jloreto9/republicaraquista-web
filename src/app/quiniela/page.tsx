import type { Metadata } from "next";
import { QuinielaView } from "@/components/quiniela/quiniela-view";

export const metadata: Metadata = {
  title: "La Quiniela Caraquista | RepubliCaraquistApp",
  description:
    "Pronostica los ganadores de cada jornada LVBP, juega el Reto Leones, vence al modelo y sube en la tabla de posiciones caraquista.",
};

export const dynamic = "force-dynamic";

export default function QuinielaPage() {
  return <QuinielaView />;
}
