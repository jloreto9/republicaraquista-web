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
  TrendingUp,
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

/**
 * 5 enlaces directos de 1 clic en el TopNavbar de escritorio.
 */
export const primaryNavLinks: NavItem[] = [
  {
    name: "Leones Stats",
    href: "/",
    icon: LayoutDashboard,
    description: "Rendimiento, splits y series de Leones del Caracas",
  },
  {
    name: "Jugadores",
    href: "/jugadores",
    icon: Search,
    description: "Perfiles activos y archivo histórico 1946–2026",
  },
  {
    name: "Líderes",
    href: "/individuales",
    icon: Users,
    description: "Bateo, pitcheo y fildeo con percentiles LVBP",
  },
  {
    name: "En Vivo",
    href: "/game-center",
    icon: Tv,
    description: "Jugada a jugada, zona de strike y boxscore",
  },
  {
    name: "Posiciones",
    href: "/standings",
    icon: Trophy,
    description: "Tabla LVBP, Power Rankings y probabilidades",
  },
];

const temporadaItems: NavItem[] = [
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
  {
    name: "Bullpen y Lineups",
    href: "/bullpen",
    icon: Shield,
    description: "Disponibilidad de relevistas y alineaciones",
  },
  {
    name: "NotiCueva",
    href: "/noticueva",
    icon: Newspaper,
    description: "Noticias y reportes de los Leones",
  },
];

const analiticaAvanzadaItems: NavItem[] = [
  {
    name: "Estadísticas Colectivas",
    href: "/colectivas",
    icon: BarChart3,
    description: "Rendimiento ofensivo y pitcheo por equipo",
  },
  {
    name: "Resumen de Pitcheo",
    href: "/pitching",
    icon: Radio,
    description: "Repertorio, uso de lanzamientos y control",
  },
  {
    name: "Matchup 360",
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
  {
    name: "Factores de Parque",
    href: "/park-factors",
    icon: Landmark,
    description: "Efecto ofensivo por estadio de la LVBP",
  },
  {
    name: "Probabilidades",
    href: "/probabilidades",
    icon: TrendingUp,
    description: "Proyecciones y líneas de cada jornada LVBP",
  },
];

/**
 * 2 menús desplegables secundarios en el TopNavbar de escritorio.
 */
export const dropdownNavGroups: NavGroup[] = [
  {
    id: "temporada",
    category: "Temporada",
    items: temporadaItems,
  },
  {
    id: "analitica-avanzada",
    category: "Analítica Avanzada",
    items: analiticaAvanzadaItems,
  },
];

/**
 * Grupos para el drawer móvil "Más" (Lo más buscado + Analítica Avanzada).
 */
export const mobileDrawerGroups: NavGroup[] = [
  {
    id: "mas-buscado",
    category: "Lo más buscado",
    items: [
      {
        name: "Líderes Individuales",
        href: "/individuales",
        icon: Users,
        description: "Bateo, pitcheo y fildeo con percentiles LVBP",
      },
      ...temporadaItems,
    ],
  },
  {
    id: "analitica-avanzada",
    category: "Analítica Avanzada",
    items: analiticaAvanzadaItems,
  },
];

/**
 * Exportación consolidada para compatibilidad con componentes externos.
 */
export const navigationGroups: NavGroup[] = [
  {
    id: "principal",
    category: "Principal",
    items: primaryNavLinks,
  },
  ...dropdownNavGroups,
];
