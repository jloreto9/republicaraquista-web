import { editDistanceLeq1 } from "./player-search-utils";

export interface NavAssistantLink {
  title: string;
  href: string;
  action?: "open-radio";
}

export interface NavCatalogEntry {
  id: string;
  title: string;
  href: string;
  summary: string;
  keywords: readonly string[];
  action?: "open-radio";
}

export const APP_ROUTE_CATALOG: readonly NavCatalogEntry[] = [
  {
    id: "leones-stats",
    title: "Leones Stats (Inicio)",
    href: "/?tab=leones-stats",
    summary:
      "Análisis exclusivo de Leones del Caracas: pechofriadas, terreneadas, remontados, series particulares, récord por canal de TV, día/noche, extrainnings, blanqueos, semana a semana y filtro por fase (Temporada Regular, Play-In, Round Robin y Final).",
    keywords: [
      "leones stats",
      "pechofriadas",
      "pechofriada",
      "terreneadas",
      "terreneada",
      "remontados",
      "remontadas",
      "remontada",
      "record por canal",
      "canales tv",
      "canales de tv",
      "semana a semana",
      "series particulares",
      "serie particular",
      "eternos rivales",
      "contra magallanes",
      "vs magallanes",
      "contra la guaira",
      "contra tiburones",
      "contra cardenales",
      "contra lara",
      "contra tigres",
      "contra aragua",
      "contra aguilas",
      "contra zulia",
      "contra caribes",
      "contra anzoategui",
      "contra bravos",
      "contra margarita",
      "home club",
      "visitante",
      "de dia",
      "de noche",
      "extrainning",
      "extrainnings",
      "blanqueo",
      "blanqueos",
      "por dia de semana",
    ],
  },
  {
    id: "home",
    title: "Inicio · Último juego y resumen",
    href: "/",
    summary:
      "Portada principal con el resumen de temporada de Leones del Caracas, el último juego, líderes del equipo, tendencias, rachas y acceso rápido a posiciones.",
    keywords: [
      "inicio",
      "home",
      "portada",
      "ultimo juego",
      "resumen",
      "resumen de temporada",
      "dashboard",
    ],
  },
  {
    id: "team-leaders",
    title: "Líderes del equipo (Leones)",
    href: "/?tab=leaders",
    summary:
      "Ranking interno de los mejores bateadores y lanzadores de los Leones del Caracas en la temporada activa.",
    keywords: [
      "lideres del equipo",
      "lideres de leones",
      "lideres caracas",
      "mejores de leones",
      "top leones",
    ],
  },
  {
    id: "trends",
    title: "Tendencias de Leones",
    href: "/?tab=trends",
    summary:
      "Evolución reciente del rendimiento colectivo de los Leones del Caracas a lo largo de la temporada.",
    keywords: [
      "tendencias",
      "tendencia",
      "evolucion",
      "grafico temporada",
      "forma reciente",
    ],
  },
  {
    id: "rachas",
    title: "Rachas de Leones",
    href: "/?tab=rachas",
    summary:
      "Seguimiento de rachas de victorias, derrotas y momentos calientes de los Leones del Caracas.",
    keywords: [
      "rachas",
      "racha",
      "seguidos",
      "victorias seguidas",
      "derrotas seguidas",
      "momento caliente",
    ],
  },
  {
    id: "hot-streak",
    title: "Termómetro de Rachas",
    href: "/rachas",
    summary:
      "Matriz juego a juego con mapa de calor, tendencias móviles y análisis contextual en victorias y derrotas de bateadores y lanzadores LVBP.",
    keywords: [
      "termometro",
      "termometro de rachas",
      "rachas",
      "hot streak",
      "encendido",
      "slump",
      "cargando al equipo",
      "eslabon debil",
      "metronomo",
      "tendencia movil",
    ],
  },
  {
    id: "players",
    title: "Perfil de Jugadores",
    href: "/jugadores",
    summary:
      "Ficha completa de cualquier jugador activo: percentiles LVBP (0–100), splits situacionales, presión (LI), bitácora de juegos, spray chart y zona de strike.",
    keywords: [
      "jugador",
      "jugadores",
      "pelotero",
      "peloteros",
      "numeros de",
      "como batea",
      "como lanza",
      "percentiles",
      "percentil",
      "ficha",
      "perfil",
      "gamelogs",
      "bitacora",
      "carrera",
      "buscar jugador",
    ],
  },
  {
    id: "history",
    title: "Archivo Histórico LVBP (1946–2026)",
    href: "/jugadores?mode=historical",
    summary:
      "Búsqueda de jugadores y temporadas históricas de la LVBP desde 1946 hasta 2026 con bateo, pitcheo, fildeo y trayectoria completa.",
    keywords: [
      "historico",
      "historicos",
      "historia",
      "archivo historico",
      "archivo",
      "viejos",
      "leyendas",
      "leyenda",
      "1946",
      "1950",
      "1960",
      "1970",
      "1980",
      "1990",
      "2000",
      "2010",
      "2020",
      "baudilio",
      "vitico",
      "carrasquel",
      "temporadas pasadas",
      "anos anteriores",
      "all time",
    ],
  },
  {
    id: "leaders",
    title: "Stats y Líderes de Bateo LVBP",
    href: "/individuales",
    summary:
      "Tablas completas de bateo con modo Básico y Avanzado, mapas de calor por percentil LVBP y exportación CSV.",
    keywords: [
      "stats",
      "lideres",
      "individuales",
      "bateo",
      "lideres de bateo",
      "ops",
      "ops+",
      "obp",
      "slg",
      "avg",
      "promedio",
      "batting average",
      "hr",
      "jonrones",
      "jonron",
      "cuadrangulares",
      "cuadrangular",
      "hits",
      "ci",
      "rbi",
      "empujadas",
      "impulsadas",
      "woba",
      "wrc+",
      "babip",
      "iso",
      "basico",
      "avanzado",
      "csv",
      "exportar",
      "tabla de lideres",
      "tablas",
    ],
  },
  {
    id: "pitching-leaders",
    title: "Líderes de Pitcheo LVBP",
    href: "/individuales?tab=pitching",
    summary:
      "Tabla completa de lanzadores de la LVBP con ERA, ERA+, WHIP, FIP, FIP-, ponches, victorias, salvados e innings lanzados.",
    keywords: [
      "lideres de pitcheo",
      "pitcheo",
      "lanzadores",
      "era",
      "era+",
      "efectividad",
      "whip",
      "fip",
      "fip-",
      "ponches",
      "k%",
      "k/9",
      "bb/9",
      "salvados",
      "juegos salvados",
      "victorias",
      "ganados",
      "innings",
      "entradas lanzadas",
    ],
  },
  {
    id: "fielding-leaders",
    title: "Líderes de Fildeo y Defensa LVBP",
    href: "/individuales?tab=fielding",
    summary:
      "Estadísticas defensivas de la LVBP: porcentaje de fildeo, outs, asistencias, errores y doble plays por posición.",
    keywords: [
      "fildeo",
      "defensa",
      "defensiva",
      "errores",
      "error",
      "asistencias",
      "putouts",
      "doble play",
      "doble plays",
      "porcentaje de fildeo",
      "guante",
    ],
  },
  {
    id: "awards",
    title: "Premios LVBP y Proyección MVP",
    href: "/individuales?tab=awards",
    summary:
      "Carrera a los premios individuales de la temporada: MVP, Pitcher del Año, Novato del Año, Relevista del Año y Regreso del Año.",
    keywords: [
      "premios",
      "premio",
      "mvp",
      "jugador mas valioso",
      "pitcher del ano",
      "novato del ano",
      "relevista del ano",
      "regreso del ano",
      "galardones",
    ],
  },
  {
    id: "stathead",
    title: "Buscador Avanzado de Stats",
    href: "/individuales?tab=stathead",
    summary:
      "Consultas y filtros personalizados sobre bateadores y lanzadores de la LVBP (mínimos, rangos, equipos y métricas).",
    keywords: [
      "stathead",
      "buscador avanzado",
      "filtros personalizados",
      "consulta personalizada",
      "filtrar jugadores",
    ],
  },
  {
    id: "game-center",
    title: "En Vivo · Game Center",
    href: "/game-center",
    summary:
      "Seguimiento en vivo del juego de Leones: marcador, pizarra por entradas, jugada a jugada, duelo de platoon, probabilidad de victoria y boxscore.",
    keywords: [
      "en vivo",
      "vivo",
      "game center",
      "juego hoy",
      "juego de hoy",
      "partido hoy",
      "marcador",
      "pizarra",
      "play by play",
      "jugada a jugada",
      "boxscore",
      "diamante",
      "platoon",
      "scorecard",
      "anotacion",
    ],
  },
  {
    id: "standings",
    title: "Posiciones LVBP",
    href: "/standings",
    summary:
      "Tabla de posiciones oficial LVBP con cortes a Round Robin y Comodín, juegos de ventaja, récord en casa/visita y últimos 10.",
    keywords: [
      "posiciones",
      "posicion",
      "tabla",
      "clasificacion",
      "round robin",
      "comodin",
      "quien va primero",
      "playoffs",
      "juegos de ventaja",
      "diferencia",
      "standings",
    ],
  },
  {
    id: "magic",
    title: "Número Mágico y Ruta a Playoffs",
    href: "/standings?tab=magic",
    summary:
      "Número mágico actualizado para asegurar Top 4, Top 6 o primer lugar, con escenarios y ahorro por calendario.",
    keywords: [
      "numero magico",
      "magico",
      "clasificar",
      "asegurar",
      "eliminado",
      "escenarios",
      "ruta a playoffs",
      "cuantos juegos faltan",
      "m#",
    ],
  },
  {
    id: "simulator",
    title: "Simulador de Clasificación",
    href: "/standings?tab=simulator",
    summary:
      "Proyecciones y escenarios de cierre de temporada para simular qué pasa si los equipos ganan o pierden.",
    keywords: [
      "simulador",
      "simular",
      "simulador de clasificacion",
      "que pasa si ganan",
      "proyeccion playoffs",
      "monte carlo",
    ],
  },
  {
    id: "power-rankings",
    title: "Power Rankings LVBP",
    href: "/standings?tab=elo",
    summary:
      "Ranking de fuerza actualizado de las 8 franquicias de la LVBP según desempeño y diferencial de carreras.",
    keywords: [
      "power rankings",
      "power ranking",
      "ranking de fuerza",
      "ranking equipos",
      "mejor equipo",
    ],
  },
  {
    id: "draft",
    title: "Draft de Refuerzos",
    href: "/draft",
    summary:
      "Simulador de adiciones y sustituciones para el Round Robin, escenario condicional del Play-In y análisis de refuerzos para Leones del Caracas.",
    keywords: [
      "draft",
      "refuerzos",
      "adiciones",
      "sustituciones",
      "round robin",
      "quien le sirve a leones",
      "mock draft",
      "play in",
      "comodin",
      "bloqueo rival",
      "eliminados",
      "caribes",
      "bravos",
    ],
  },
  {
    id: "calendar",
    title: "Calendario Oficial y TV",
    href: "/calendario",
    summary:
      "Agenda completa de juegos de Leones del Caracas con horarios, estadios, canales de TV y sincronización con Google/Apple Calendar.",
    keywords: [
      "calendario",
      "proximo juego",
      "cuando juega",
      "cuando es el juego",
      "horario",
      "hora del juego",
      "tv",
      "television",
      "quien transmite",
      "por donde pasan",
      "ivc",
      "venevision",
      "televen",
      "bym",
      "1baseball",
      "sincronizar",
      "google calendar",
      "apple calendar",
      "agenda",
    ],
  },
  {
    id: "roster",
    title: "Roster Oficial y Staff",
    href: "/roster",
    summary:
      "Plantilla activa semanal de Leones del Caracas, cuerpo técnico (mánager y coaches) y documento PDF oficial.",
    keywords: [
      "roster",
      "plantilla",
      "nomina",
      "manager",
      "coach",
      "coaches",
      "staff",
      "cuerpo tecnico",
      "quien esta en el roster",
      "pdf",
      "importados",
    ],
  },
  {
    id: "bullpen",
    title: "Bullpen y Relevistas",
    href: "/bullpen",
    summary:
      "Rendimiento del cuerpo de relevistas de Leones del Caracas, corredores heredados (IR/IRS) y análisis de bullpen.",
    keywords: [
      "bullpen",
      "relevistas",
      "relevo",
      "cerrador",
      "heredados",
      "ir/irs",
    ],
  },
  {
    id: "bullpen-budget",
    title: "Carga y Disponibilidad del Bullpen",
    href: "/bullpen?tab=budget",
    summary:
      "Disponibilidad diaria, carga de lanzamientos recientes y presupuesto de pitcheos del bullpen de Leones.",
    keywords: [
      "disponibilidad",
      "carga del bullpen",
      "presupuesto de pitcheos",
      "cansados",
      "quien puede lanzar hoy",
      "disponibles hoy",
    ],
  },
  {
    id: "lineups",
    title: "Lineups y Orden al Bate",
    href: "/bullpen?tab=lineups",
    summary:
      "Tarjeta descargable del lineup de hoy, alineaciones más frecuentes, mapa de calor 1–9 y optimizador del orden al bate.",
    keywords: [
      "lineup",
      "lineups",
      "lineup hoy",
      "lineup de hoy",
      "alineacion",
      "alineaciones",
      "orden al bate",
      "tarjeta de lineup",
      "optimizador de lineup",
    ],
  },
  {
    id: "matchup",
    title: "Matchup 360 (H2H)",
    href: "/matchup",
    summary:
      "Comparación directa cara a cara entre bateador y lanzador con gráfico comparativo y tarjeta descargable.",
    keywords: [
      "matchup",
      "h2h",
      "cara a cara",
      "duelo",
      "bateador vs lanzador",
      "bvp",
      "versus",
      "vs",
      "comparar jugadores",
    ],
  },
  {
    id: "spray-charts",
    title: "Spray Charts y Zona de Strike",
    href: "/spray-charts",
    summary:
      "Mapa de batazos (Pull, Center, Oppo), dureza de contacto BIS, simulador de estadios y mapa de calor de la zona de strike.",
    keywords: [
      "spray",
      "spray chart",
      "spray charts",
      "batazos",
      "mapa de batazos",
      "zona de strike",
      "zonas",
      "pull",
      "oppo",
      "would it dong",
      "simulador estadio",
      "disciplina",
      "o-swing",
      "z-contact",
      "whiff",
      "contacto",
    ],
  },
  {
    id: "colectivas",
    title: "Estadísticas Colectivas",
    href: "/colectivas",
    summary:
      "Comparativa de ofensiva, pitcheo y fildeo colectivo entre los 8 equipos de la LVBP (modernas e históricas).",
    keywords: [
      "colectivas",
      "colectivo",
      "por equipo",
      "equipos",
      "ofensiva equipo",
      "pitcheo colectivo",
      "fildeo colectivo",
      "comparar equipos",
    ],
  },
  {
    id: "pitching",
    title: "Resumen de Pitcheo",
    href: "/pitching",
    summary:
      "Análisis de repertorio, uso de lanzamientos, control, CSW%, Whiff% y bitácoras de abridores y relevistas.",
    keywords: [
      "pitching",
      "repertorio",
      "lanzamientos",
      "csw",
      "swstr",
      "control",
      "abridores",
      "resumen de pitcheo",
      "pitcheos",
    ],
  },
  {
    id: "wpa",
    title: "Win Expectancy y WPA",
    href: "/wpa",
    summary:
      "Impacto real en probabilidad de victoria (WPA), matriz RE24 y jugadores más decisivos en momentos de presión.",
    keywords: [
      "wpa",
      "re24",
      "win expectancy",
      "clutch",
      "presion",
      "probabilidad de ganar",
      "leverage",
      "expectativa",
    ],
  },
  {
    id: "situacional",
    title: "Splits Situacionales",
    href: "/situacional",
    summary:
      "Rendimiento de Leones y rivales con corredores en posición anotadora (RISP), 2 outs, bases llenas y dejados en base (LOB).",
    keywords: [
      "situacional",
      "risp",
      "bases llenas",
      "2 outs",
      "dos outs",
      "corredores",
      "lob",
      "dejados en base",
      "splits",
    ],
  },
  {
    id: "park-factors",
    title: "Factores de Parque",
    href: "/park-factors",
    summary:
      "Efecto ofensivo de cada estadio de la LVBP, incluyendo el Estadio Monumental Simón Bolívar.",
    keywords: [
      "parque",
      "parques",
      "estadio",
      "estadios",
      "monumental",
      "park factors",
      "factor de parque",
      "altura",
      "dimensiones",
      "chico carrasquel",
      "jose bernardo perez",
      "antonio herrera gutierrez",
      "luis aparicio",
      "forum de la guaira",
      "jose perez colmenares",
      "nueva esparta",
    ],
  },
  {
    id: "probabilidades",
    title: "Probabilidades y Props",
    href: "/probabilidades",
    summary:
      "Proyecciones por partido, probabilidades de victoria, totales alternos, F5, NRFI/YRFI, props de bateadores y abridores, y tarjeta compartible HD.",
    keywords: [
      "probabilidades",
      "probabilidad",
      "props",
      "pronosticos",
      "pronostico",
      "totales",
      "f5",
      "nrfi",
      "yrfi",
      "ponches",
      "hits",
      "lineas",
      "favorito",
    ],
  },
  {
    id: "noticueva",
    title: "NotiCueva",
    href: "/noticueva",
    summary:
      "Noticias, reportes diarios, lesiones y novedades de los Leones del Caracas.",
    keywords: [
      "noticias",
      "noticia",
      "noticueva",
      "reportes",
      "lesiones",
      "lesion",
      "lesionado",
      "twitter",
      "novedades",
    ],
  },
  {
    id: "mas",
    title: "Más · Todas las secciones",
    href: "/mas",
    summary:
      "Menú completo a pantalla con todos los módulos, selector de temporada (1946–2026) y buscador rápido.",
    keywords: [
      "mas",
      "menu",
      "todas las secciones",
      "indice",
      "cambiar temporada",
      "temporada",
      "donde esta",
      "navegacion",
    ],
  },
  {
    id: "radio",
    title: "Abrir Circuito Radial (La Mega 107.3 FM)",
    href: "#radio",
    summary:
      "Reproductor oficial del circuito radial de los Leones del Caracas para escuchar la transmisión en vivo.",
    keywords: [
      "radio",
      "la mega",
      "escuchar",
      "audio",
      "transmision radial",
      "union radio",
      "oyentes",
      "emisora",
    ],
    action: "open-radio",
  },
];

const ALLOWED_EXACT_HREFS = new Set(APP_ROUTE_CATALOG.map((e) => e.href));

const PLAYER_RESERVED_TOKENS = new Set([
  "leones",
  "caracas",
  "lvbp",
  "equipo",
  "equipos",
  "temporada",
  "temporadas",
  "liga",
  "bullpen",
  "posiciones",
  "posicion",
  "tabla",
  "tablas",
  "calendario",
  "roster",
  "plantilla",
  "staff",
  "noticias",
  "noticia",
  "noticueva",
  "lesion",
  "lesiones",
  "lideres",
  "stats",
  "estadisticas",
  "bateo",
  "pitcheo",
  "fildeo",
  "defensa",
  "parque",
  "parques",
  "estadio",
  "estadios",
  "monumental",
  "radio",
  "emisora",
  "audio",
  "juego",
  "partido",
  "hoy",
  "vivo",
  "historico",
  "historicos",
  "historia",
  "archivo",
  "jugador",
  "jugadores",
  "pelotero",
  "peloteros",
  "probabilidades",
  "probabilidad",
  "props",
  "pronostico",
  "pronosticos",
  "numero",
  "magico",
  "spray",
  "chart",
  "charts",
  "zona",
  "zonas",
  "strike",
  "pechofriadas",
  "pechofriada",
  "terreneadas",
  "terreneada",
  "remontados",
  "remontadas",
  "racha",
  "rachas",
  "tendencia",
  "tendencias",
  "tv",
  "canal",
  "canales",
  "semana",
  "premios",
  "premio",
  "mvp",
  "simulador",
  "power",
  "ranking",
  "rankings",
  "lineup",
  "lineups",
  "alineacion",
  "matchup",
  "duelo",
  "bvp",
  "h2h",
  "wpa",
  "re24",
  "risp",
  "lob",
  "situacional",
  "colectivas",
  "colectivo",
  "relevistas",
  "relevo",
  "cerrador",
  "disponibilidad",
  "menu",
  "mas",
  "ayuda",
  "hola",
  "buenas",
  "buenos",
  "dias",
  "tardes",
  "noches",
  "gracias",
  "que",
  "tal",
  "como",
  "estas",
  "todos",
  "un",
  "una",
  "el",
  "la",
  "los",
  "las",
  "mi",
  "algo",
  "nada",
  "por",
  "favor",
  "app",
  "aqui",
  "puedo",
  "quiero",
  "necesito",
  "donde",
  "cuando",
  "cual",
  "cuales",
  "cuanto",
  "cuantos",
  "esta",
  "estan",
  "estoy",
  "ver",
  "veo",
  "buscar",
  "busco",
  "encontrar",
  "consigo",
  "muestrame",
  "dame",
  "tiene",
  "lleva",
  "hace",
  "hecho",
  "batea",
  "bateando",
  "lanza",
  "lanzando",
  "jugando",
  "de",
  "del",
  "al",
  "en",
  "con",
  "sin",
  "para",
  "sobre",
  "ops",
  "ops+",
  "obp",
  "slg",
  "avg",
  "promedio",
  "hr",
  "jonron",
  "jonrones",
  "hit",
  "hits",
  "ci",
  "rbi",
  "empujadas",
  "era",
  "era+",
  "efectividad",
  "whip",
  "fip",
  "fip-",
  "woba",
  "wrc+",
  "babip",
  "iso",
  "csw",
  "swstr",
  "whiff",
  "ponches",
  "salvados",
  "victorias",
  "innings",
  "turnos",
  "percentil",
  "percentiles",
  "split",
  "splits",
  "batazo",
  "batazos",
  "perfil",
  "ficha",
  "numeros",
  "numero",
  "bitacora",
  "gamelogs",
  "carrera",
  "boxscore",
  "pizarra",
  "marcador",
  "horario",
  "agenda",
  "standings",
  "clasificacion",
  "playoffs",
  "round",
  "robin",
  "comodin",
  "ultimo",
  "proximo",
  "magallanes",
  "tiburones",
  "guaira",
  "cardenales",
  "lara",
  "tigres",
  "aragua",
  "aguilas",
  "zulia",
  "caribes",
  "anzoategui",
  "bravos",
  "margarita",
]);

const PURE_CONVERSATION_OR_NAV_TOKENS = new Set([
  "hola",
  "buenas",
  "buenos",
  "gracias",
  "saludos",
  "ayuda",
  "menu",
  "posiciones",
  "posicion",
  "standings",
  "clasificacion",
  "calendario",
  "horario",
  "bullpen",
  "relevistas",
  "roster",
  "plantilla",
  "staff",
  "pechofriadas",
  "pechofriada",
  "terreneadas",
  "terreneada",
  "remontados",
  "remontadas",
  "noticias",
  "noticueva",
  "lesion",
  "lesiones",
  "estadio",
  "estadios",
  "parque",
  "parques",
  "monumental",
  "radio",
  "emisora",
  "probabilidades",
  "props",
  "pronostico",
  "pronosticos",
  "simulador",
  "premios",
  "colectivas",
  "situacional",
  "magico",
  "tendencias",
  "rachas",
  "lineup",
  "lineups",
  "alineacion",
  "vivo",
  "pizarra",
  "marcador",
  "boxscore",
  "power",
  "rankings",
  "historico",
  "historicos",
  "historia",
  "archivo",
]);

const BARE_STRIP_TOKENS = new Set([
  "donde",
  "veo",
  "ver",
  "esta",
  "estan",
  "estoy",
  "consigo",
  "encuentro",
  "buscar",
  "busco",
  "muestrame",
  "dame",
  "quiero",
  "puedo",
  "el",
  "la",
  "los",
  "las",
  "un",
  "una",
  "de",
  "del",
  "al",
  "en",
  "con",
  "sin",
  "para",
  "por",
  "favor",
  "sobre",
  "que",
  "como",
  "cual",
  "cuanto",
  "cuantos",
  "va",
  "hace",
  "tiene",
  "lleva",
  "stats",
  "estadisticas",
  "numeros",
  "numero",
  "ops",
  "ops+",
  "obp",
  "slg",
  "avg",
  "promedio",
  "hr",
  "jonron",
  "jonrones",
  "hits",
  "ci",
  "rbi",
  "empujadas",
  "era",
  "era+",
  "efectividad",
  "whip",
  "fip",
  "fip-",
  "woba",
  "wrc+",
  "babip",
  "iso",
  "csw",
  "swstr",
  "whiff",
  "percentil",
  "percentiles",
  "spray",
  "chart",
  "charts",
  "zona",
  "strike",
  "batazos",
  "batea",
  "bateando",
  "bateo",
  "lanza",
  "lanzando",
  "pitcheo",
  "pitching",
  "perfil",
  "ficha",
  "split",
  "splits",
  "gamelogs",
  "bitacora",
  "jugador",
  "jugadores",
  "pelotero",
  "peloteros",
  "leones",
  "caracas",
  "lvbp",
  "temporada",
  "hoy",
  "aqui",
  "app",
]);

function stemSpanishLight(token: string): string {
  if (token.length < 5) return token;
  if (token.endsWith("es") && token.length >= 6) return token.slice(0, -2);
  if (token.endsWith("s")) return token.slice(0, -1);
  return token;
}

function titleCaseCandidate(raw: string): string {
  return raw
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function normalizeQuery(text: string): string {
  return (text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[¿?¡!.,;:()"'`]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractPlayerCandidate(query: string): string | null {
  const norm = normalizeQuery(query);
  if (!norm) return null;

  const patterns: RegExp[] = [
    /(?:cuantos|cuantas|cual|como)\s+(?:jonrones|hr|hits|promedio|avg|ops|era|efectividad|ponches|k|empujadas|ci|rbi|whip|woba|fip|wpa|salvados|victorias|juegos|innings|turnos|percentiles|splits|batazos|spray)\s+(?:tiene|lleva|de|del|para|batea|lanza)\s+([a-z][a-z\s'-]{1,36})$/,
    /(?:numeros|estadisticas|stats|ficha|perfil|splits|percentiles|batea|lanza|avg|ops|era|whip|fip|wpa|woba|spray|batazos)\s+(?:de|del|para)\s+([a-z][a-z\s'-]{1,36})$/,
    /(?:como\s+(?:esta|va)\s+(?:bateando|lanzando|jugando))\s+([a-z][a-z\s'-]{1,36})$/,
    /(?:que\s+(?:esta\s+haciendo|ha\s+hecho|hace)|como\s+va|como\s+batea|como\s+lanza|como\s+esta)\s+([a-z][a-z\s'-]{1,36})$/,
    /(?:muestrame|quiero\s+ver|dame|busco|buscar|busca|encontrar|encuentro|veo|ver)\s+(?:a|al\s+jugador|al\s+pelotero)\s+([a-z][a-z\s'-]{1,36})$/,
    /(?:muestrame|quiero\s+ver|dame|busco|buscar|busca)\s+([a-z][a-z\s'-]{1,36})$/,
    /(?:donde\s+(?:esta|veo|consigo|encuentro))\s+(?:a\s+)?([a-z][a-z\s'-]{1,36})$/,
  ];

  for (const pattern of patterns) {
    const match = norm.match(pattern);
    if (!match?.[1]) continue;

    const candidate = match[1]
      .replace(
        /\b(en|de|la|el|los|las|esta|temporada|lvbp|caracas|leones|hoy|aqui|app)\b.*$/,
        ""
      )
      .trim();

    if (!candidate || candidate.length < 3) continue;
    const tokens = candidate.split(/\s+/).filter(Boolean);
    if (tokens.length === 0 || tokens.length > 3) continue;
    if (tokens.every((t) => PLAYER_RESERVED_TOKENS.has(t))) continue;

    return titleCaseCandidate(candidate);
  }

  return null;
}

/**
 * Extrae un posible nombre de jugador directo o acompañado de métricas
 * (ej. "Erick Leal", "Bericoto", "Bericoto OPS", "Rondón spray chart").
 */
export function extractBarePlayerCandidate(query: string): string | null {
  const norm = normalizeQuery(query);
  if (!norm) return null;

  const rawTokens = norm.split(" ").filter(Boolean);
  // Si parece una frase de saludo o navegación pura, descartar rápido
  if (rawTokens.some((t) => PURE_CONVERSATION_OR_NAV_TOKENS.has(t))) {
    return null;
  }

  const remaining = rawTokens.filter(
    (t) => !BARE_STRIP_TOKENS.has(t) && !/^(19\d\d|20\d\d)$/.test(t)
  );

  if (remaining.length === 0 || remaining.length > 3) return null;
  if (!remaining.every((t) => /^[a-z'-]+$/.test(t))) return null;
  if (Math.max(...remaining.map((t) => t.length)) < 3) return null;
  if (remaining.every((t) => PLAYER_RESERVED_TOKENS.has(t))) return null;

  return titleCaseCandidate(remaining.join(" "));
}

export interface LocalRouteResult {
  confident: boolean;
  bestScore: number;
  answer: string;
  links: NavAssistantLink[];
}

export function routeLocally(query: string): LocalRouteResult {
  const norm = normalizeQuery(query);
  if (!norm) {
    return {
      confident: false,
      bestScore: 0,
      answer: "Pregúntame dónde está cualquier sección, métrica o jugador de la app.",
      links: [
        { title: "Inicio · Último juego y resumen", href: "/" },
        { title: "Perfil de Jugadores", href: "/jugadores" },
        { title: "Stats y Líderes de Bateo LVBP", href: "/individuales" },
      ],
    };
  }

  const queryTokens = norm.split(" ").filter((t) => t.length >= 2);
  const queryStems = queryTokens.map(stemSpanishLight);
  const mentionsHistoricalYear = /\b(19[4-9]\d|20[0-1]\d|202[0-4])\b/.test(norm);
  const scored: Array<{ entry: NavCatalogEntry; score: number }> = [];

  for (const entry of APP_ROUTE_CATALOG) {
    let score = 0;

    if (entry.id === "history" && mentionsHistoricalYear) {
      score += 12;
    }

    for (const kw of entry.keywords) {
      const nkw = normalizeQuery(kw);
      if (!nkw) continue;

      if (norm === nkw) {
        score += 20;
      } else if (nkw.includes(" ") && norm.includes(nkw)) {
        score += 10 + Math.min(4, nkw.split(" ").length);
      } else if (queryTokens.includes(nkw) && nkw.length >= 2) {
        score += 7;
      } else if (nkw.length >= 5) {
        const kwStem = stemSpanishLight(nkw);
        if (norm.includes(nkw)) {
          score += 6;
        } else if (queryStems.includes(kwStem)) {
          score += 6;
        } else if (queryTokens.some((qt) => qt.length >= 5 && editDistanceLeq1(qt, nkw))) {
          score += 6;
        }
      }
    }

    const normTitle = normalizeQuery(entry.title);
    for (const qt of queryTokens) {
      if (qt.length >= 4 && normTitle.includes(qt)) {
        score += 2;
      }
    }

    if (score > 0) {
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];

  if (best && best.score >= 6) {
    const topEntries = scored
      .filter((s) => s.score >= Math.max(5, best.score * 0.45))
      .slice(0, 3);
    const links: NavAssistantLink[] = topEntries.map(({ entry }) => ({
      title: entry.title,
      href: entry.href,
      ...(entry.action ? { action: entry.action } : {}),
    }));

    const answer =
      best.entry.action === "open-radio"
        ? "Puedes abrir el circuito radial de los Leones directo desde el botón de radio del encabezado o tocando el enlace aquí abajo."
        : `Eso lo encuentras en **${best.entry.title}**: ${best.entry.summary}`;

    return { confident: true, bestScore: best.score, answer, links };
  }

  return {
    confident: false,
    bestScore: best?.score ?? 0,
    answer:
      "No encontré una coincidencia exacta, pero aquí tienes los accesos más usados para explorar la app:",
    links: [
      { title: "Inicio · Último juego y resumen", href: "/" },
      { title: "Perfil de Jugadores", href: "/jugadores" },
      { title: "Más · Todas las secciones", href: "/mas" },
    ],
  };
}

export function sanitizeAssistantLinks(raw: unknown): NavAssistantLink[] {
  if (!Array.isArray(raw)) return [];
  const out: NavAssistantLink[] = [];
  const seen = new Set<string>();

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const hrefRaw = typeof rec.href === "string" ? rec.href.trim() : "";
    if (!hrefRaw || seen.has(hrefRaw)) continue;

    // Permitir solo rutas exactas del catálogo o perfiles /jugadores validados
    const isCatalogHref = ALLOWED_EXACT_HREFS.has(hrefRaw);
    const isPlayerProfileHref =
      /^\/jugadores\?player=\d+(?:&type=(?:batter|pitcher))?(?:&season=\d{4})?$/.test(hrefRaw) ||
      /^\/jugadores\?mode=historical&hid=[a-zA-Z0-9_-]+$/.test(hrefRaw);

    if (!isCatalogHref && !isPlayerProfileHref) continue;

    const catalogMatch = APP_ROUTE_CATALOG.find((e) => e.href === hrefRaw);
    const titleRaw = typeof rec.title === "string" ? rec.title.trim() : "";
    const title = (titleRaw || catalogMatch?.title || "Ir a la sección").slice(0, 64);

    out.push({
      title,
      href: hrefRaw,
      ...(catalogMatch?.action ? { action: catalogMatch.action } : {}),
    });
    seen.add(hrefRaw);
    if (out.length >= 3) break;
  }

  return out;
}

export interface ParsedAssistantResponse {
  answer: string;
  links: NavAssistantLink[];
}

export function parseLlmJsonResponse(rawText: string): ParsedAssistantResponse | null {
  if (!rawText || typeof rawText !== "string") return null;

  let cleaned = rawText.trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    cleaned = fenced[1].trim();
  } else {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      cleaned = cleaned.slice(start, end + 1);
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object") return null;
  const obj = parsed as Record<string, unknown>;
  const answer = typeof obj.answer === "string" ? obj.answer.trim() : "";
  if (!answer) return null;

  const links = sanitizeAssistantLinks(obj.links);
  return {
    answer: answer.slice(0, 320),
    links,
  };
}

export function buildCompactCatalogForPrompt(): string {
  return JSON.stringify(
    APP_ROUTE_CATALOG.map((e) => ({
      title: e.title,
      href: e.href,
      summary: e.summary,
    }))
  );
}
