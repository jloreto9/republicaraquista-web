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
  History,
  ClipboardList,
  Flame,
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
 * 6 accesos directos estilo app en el TopNavbar de escritorio (sin dropdowns).
 */
export const primaryNavLinks: NavItem[] = [
  {
    name: "Leones",
    href: "/",
    icon: LayoutDashboard,
    description: "Rendimiento, splits y series de Leones del Caracas",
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
  {
    name: "Stats",
    href: "/individuales",
    icon: Users,
    description: "Bateo, pitcheo y fildeo con percentiles LVBP",
  },
  {
    name: "Calendario",
    href: "/calendario",
    icon: Calendar,
    description: "Agenda de juegos y transmisiones TV",
  },
  {
    name: "NotiCueva",
    href: "/noticueva",
    icon: Newspaper,
    description: "Noticias y reportes de los Leones",
  },
];

const jugadoresHistoriaItems: NavItem[] = [
  {
    name: "Buscador de Jugadores",
    href: "/jugadores",
    icon: Search,
    description: "Perfiles activos, splits, zonas y percentiles LVBP",
  },
  {
    name: "Archivo Histórico LVBP",
    href: "/jugadores?mode=historical",
    icon: History,
    description: "Temporadas y figuras desde 1946 hasta 2026",
  },
  {
    name: "Líderes y Stats",
    href: "/individuales",
    icon: Users,
    description: "Tablas de bateo, pitcheo y fildeo por temporada",
  },
];

const temporadaItems: NavItem[] = [
  {
    name: "Calendario Oficial",
    href: "/calendario",
    icon: Calendar,
    description: "Agenda de juegos, resultados y transmisiones TV",
  },
  {
    name: "Roster y Staff",
    href: "/roster",
    icon: UserCheck,
    description: "Plantilla activa semanal y cuerpo técnico",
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
    description: "Noticias y reportes diarios de los Leones",
  },
  {
    name: "Draft de Refuerzos",
    href: "/draft",
    icon: ClipboardList,
    description: "Simulador de adiciones, sustituciones y análisis para Leones",
  },
  {
    name: "La Quiniela",
    href: "/quiniela",
    icon: Trophy,
    description: "Pronósticos diarios LVBP, Reto Leones y tabla caraquista",
  },
];

const analiticaAvanzadaItems: NavItem[] = [
  {
    name: "Matchup 360 H2H",
    href: "/matchup",
    icon: GitCompare,
    description: "Enfrentamientos directos bateador vs lanzador",
  },
  {
    name: "Spray Charts y Zonas",
    href: "/spray-charts",
    icon: Target,
    description: "Distribución de batazos y mapas de strike",
  },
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
  {
    name: "Termómetro de Rachas",
    href: "/rachas",
    icon: Flame,
    description: "Rendimiento juego a juego, tendencias móviles y contexto G/P",
  },
];

/**
 * Secciones del Hub a pantalla completa `/mas`.
 */
export const masHubSections: NavGroup[] = [
  {
    id: "jugadores-historia",
    category: "Jugadores e Historia",
    items: jugadoresHistoriaItems,
  },
  {
    id: "temporada-equipo",
    category: "Temporada y Equipo",
    items: temporadaItems,
  },
  {
    id: "analitica-avanzada",
    category: "Analítica Avanzada",
    items: analiticaAvanzadaItems,
  },
];

/**
 * Exports previos conservados por compatibilidad.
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

export const mobileDrawerGroups: NavGroup[] = masHubSections;

export const navigationGroups: NavGroup[] = [
  {
    id: "principal",
    category: "Principal",
    items: primaryNavLinks,
  },
  ...dropdownNavGroups,
];
