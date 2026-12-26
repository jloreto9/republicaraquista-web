import {
  LayoutDashboard,
  Trophy,
  Users,
  Search,
  BarChart3,
  GitCompare,
  PieChart,
  Target,
  Shield,
  Activity,
  Radio,
  Calendar,
  Newspaper,
  UserCheck,
  Tv,
  Landmark,
  LucideIcon,
} from "lucide-react";

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  description?: string;
  badge?: string;
  isPending?: boolean;
}

export interface NavGroup {
  id: string;
  category: string;
  items: NavItem[];
}

export const navigationGroups: NavGroup[] = [
  {
    id: "en-vivo",
    category: "En Vivo",
    items: [
      {
        name: "Centro de Mando",
        href: "/",
        icon: LayoutDashboard,
        description: "Jornada, marcadores y resumen diario",
      },
      {
        name: "Game Center",
        href: "/game-center",
        icon: Tv,
        description: "Jugada a jugada, zona de strike y boxscore",
      },
      {
        name: "NotiCueva",
        href: "/noticueva",
        icon: Newspaper,
        description: "Noticias y reportes de los Leones",
      },
    ],
  },
  {
    id: "temporada",
    category: "Temporada",
    items: [
      {
        name: "Posiciones",
        href: "/standings",
        icon: Trophy,
        description: "Tabla LVBP, Power Rankings y probabilidades",
      },
      {
        name: "Calendario Oficial",
        href: "/calendario",
        icon: Calendar,
        description: "Agenda de juegos y transmisiones TV",
      },
      {
        name: "Roster y Staff",
        href: "/roster",
        icon: UserCheck,
        description: "Plantilla activa y cuerpo técnico",
      },
    ],
  },
  {
    id: "lideres",
    category: "Líderes",
    items: [
      {
        name: "Líderes Individuales",
        href: "/individuales",
        icon: Users,
        description: "Bateo, pitcheo y fildeo con percentiles LVBP",
      },
      {
        name: "Buscador de Jugadores",
        href: "/jugadores",
        icon: Search,
        description: "Perfiles activos y archivo histórico 1946–2026",
      },
      {
        name: "Estadísticas Colectivas",
        href: "/colectivas",
        icon: BarChart3,
        description: "Rendimiento ofensivo y pitcheo por equipo",
      },
    ],
  },
  {
    id: "analitica-avanzada",
    category: "Analítica Avanzada",
    items: [
      {
        name: "Resumen de Pitcheo",
        href: "/pitching",
        icon: Radio,
        description: "Repertorio, uso de lanzamientos y control",
      },
      {
        name: "Matchup 360 (H2H)",
        href: "/matchup",
        icon: GitCompare,
        description: "Enfrentamientos directos bateador vs lanzador",
      },
      {
        name: "Win Expectancy y WPA",
        href: "/wpa",
        icon: Activity,
        description: "Impacto en probabilidad de victoria y RE24",
      },
      {
        name: "Splits Situacionales",
        href: "/situacional",
        icon: PieChart,
        description: "Rendimiento con corredores, outs y presión",
      },
      {
        name: "Spray Charts",
        href: "/spray-charts",
        icon: Target,
        description: "Distribución de batazos y dirección en el campo",
      },
    ],
  },
  {
    id: "mas",
    category: "Más",
    items: [
      {
        name: "Bullpen y Lineups",
        href: "/bullpen",
        icon: Shield,
        description: "Disponibilidad de relevistas y alineaciones",
      },
      {
        name: "Factores de Parque",
        href: "/park-factors",
        icon: Landmark,
        description: "Efecto ofensivo por estadio de la LVBP",
      },
    ],
  },
];
