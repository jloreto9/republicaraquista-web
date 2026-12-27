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
    id: "home",
    title: "Inicio · Último juego y Leones Stats",
    href: "/",
    summary:
      "Resumen de temporada de Leones, último juego, pestaña Leones Stats (pechofriadas, terreneadas, remontados, con/sin Rondón, series particulares, canales de TV y semana a semana), tendencias, rachas y posiciones.",
    keywords: [
      "inicio",
      "home",
      "portada",
      "ultimo juego",
      "resumen",
      "resumen de temporada",
      "leones stats",
      "pechofriadas",
      "pechofriada",
      "terreneadas",
      "terreneada",
      "remontados",
      "remontadas",
      "con rondon",
      "sin rondon",
      "rondon",
      "canales tv",
      "canales de tv",
      "record por canal",
      "semana a semana",
      "series particulares",
      "home club",
      "visitante",
      "de dia",
      "de noche",
      "extrainning",
      "blanqueo",
      "racha",
      "rachas",
      "tendencias",
      "lideres del equipo",
      "por dia de semana",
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
    title: "Stats y Líderes LVBP",
    href: "/individuales",
    summary:
      "Tablas completas de bateo, pitcheo y fildeo con modo Básico y Avanzado, mapas de calor por percentil LVBP, premios, splits y exportación CSV.",
    keywords: [
      "stats",
      "lideres",
      "individuales",
      "bateo",
      "pitcheo",
      "fildeo",
      "ops",
      "avg",
      "promedio",
      "hr",
      "jonrones",
      "cuadrangulares",
      "ci",
      "empujadas",
      "impulsadas",
      "era",
      "efectividad",
      "whip",
      "woba",
      "wrc+",
      "fip",
      "basico",
      "avanzado",
      "premios",
      "mvp",
      "csv",
      "exportar",
      "tabla de lideres",
      "tablas",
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
      "lineup hoy",
      "diamante",
      "platoon",
      "scorecard",
      "anotacion",
    ],
  },
  {
    id: "standings",
    title: "Posiciones y Power Rankings",
    href: "/standings",
    summary:
      "Tabla de posiciones LVBP con cortes a Round Robin y Comodín, Power Rankings, simulador de clasificación y probabilidades por franquicia.",
    keywords: [
      "posiciones",
      "tabla",
      "clasificacion",
      "round robin",
      "comodin",
      "power rankings",
      "simulador",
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
    title: "Bullpen y Lineups",
    href: "/bullpen",
    summary:
      "Disponibilidad y carga reciente de los relevistas de Leones del Caracas junto al optimizador de alineación.",
    keywords: [
      "bullpen",
      "relevistas",
      "relevo",
      "disponibilidad",
      "cerrador",
      "lineup optimo",
      "alineacion",
      "lineups",
      "orden al bate",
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
      "mapa",
      "zona de strike",
      "zonas",
      "pull",
      "oppo",
      "would it dong",
      "simulador estadio",
      "disciplina",
      "o-swing",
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
    ],
  },
  {
    id: "probabilidades",
    title: "Probabilidades y Cuotas",
    href: "/probabilidades",
    summary:
      "Proyecciones por partido, probabilidades de victoria, líneas, cuotas y tarjeta compartible HD.",
    keywords: [
      "probabilidades",
      "probabilidad",
      "cuotas",
      "pronosticos",
      "apuestas",
      "lineas",
      "tipster",
      "favorito",
      "odds",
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
  "tabla",
  "calendario",
  "roster",
  "staff",
  "noticias",
  "noticueva",
  "lideres",
  "stats",
  "estadisticas",
  "bateo",
  "pitcheo",
  "fildeo",
  "parque",
  "parques",
  "estadio",
  "estadios",
  "radio",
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
  "cuotas",
  "numero",
  "magico",
  "spray",
  "zona",
  "strike",
  "pechofriadas",
  "terreneadas",
  "remontados",
  "racha",
  "rachas",
  "tv",
  "canal",
  "canales",
  "semana",
  "todos",
  "un",
  "una",
  "el",
  "la",
  "los",
  "las",
  "mi",
  "algo",
]);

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
    /(?:numeros|estadisticas|stats|ficha|perfil|splits|percentiles|batea|lanza|avg|ops|era)\s+(?:de|del|para)\s+([a-z][a-z\s'-]{1,36})$/,
    /(?:que\s+esta\s+haciendo|que\s+hace|como\s+va|como\s+batea|como\s+lanza|como\s+esta)\s+([a-z][a-z\s'-]{1,36})$/,
    /(?:buscar|busca|encontrar|encuentro|veo|ver)\s+(?:a|al\s+jugador|al\s+pelotero)\s+([a-z][a-z\s'-]{1,36})$/,
    /(?:donde\s+(?:esta|veo|consigo|encuentro))\s+(?:a\s+)?([a-z][a-z\s'-]{1,36})$/,
  ];

  for (const pattern of patterns) {
    const match = norm.match(pattern);
    if (!match?.[1]) continue;

    const candidate = match[1]
      .replace(/\b(en|de|la|el|los|las|esta|temporada|lvbp|caracas|leones|hoy|aqui|app)\b.*$/, "")
      .trim();

    if (!candidate || candidate.length < 3) continue;
    const tokens = candidate.split(/\s+/).filter(Boolean);
    if (tokens.length === 0 || tokens.length > 3) continue;
    if (tokens.every((t) => PLAYER_RESERVED_TOKENS.has(t))) continue;

    return candidate
      .split(" ")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }

  return null;
}

export interface LocalRouteResult {
  confident: boolean;
  answer: string;
  links: NavAssistantLink[];
}

export function routeLocally(query: string): LocalRouteResult {
  const norm = normalizeQuery(query);
  if (!norm) {
    return {
      confident: false,
      answer: "Pregúntame dónde está cualquier sección, métrica o jugador de la app.",
      links: [
        { title: "Inicio · Último juego y Leones Stats", href: "/" },
        { title: "Perfil de Jugadores", href: "/jugadores" },
        { title: "Stats y Líderes LVBP", href: "/individuales" },
      ],
    };
  }

  const queryTokens = norm.split(" ").filter((t) => t.length >= 2);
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
        score += 18;
      } else if (nkw.includes(" ") && norm.includes(nkw)) {
        score += 10 + Math.min(4, nkw.split(" ").length);
      } else if (norm.includes(nkw) && nkw.length >= 4) {
        score += 6;
      } else if (queryTokens.includes(nkw) && nkw.length >= 2) {
        score += 5;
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
    const topEntries = scored.filter((s) => s.score >= Math.max(5, best.score * 0.45)).slice(0, 3);
    const links: NavAssistantLink[] = topEntries.map(({ entry }) => ({
      title: entry.title,
      href: entry.href,
      ...(entry.action ? { action: entry.action } : {}),
    }));

    const answer =
      best.entry.action === "open-radio"
        ? "Puedes abrir el circuito radial de los Leones directo desde el botón de radio del encabezado o tocando el enlace aquí abajo."
        : `Eso lo encuentras en **${best.entry.title}**: ${best.entry.summary}`;

    return { confident: true, answer, links };
  }

  return {
    confident: false,
    answer:
      "No encontré una coincidencia exacta, pero aquí tienes los accesos más usados para explorar la app:",
    links: [
      { title: "Inicio · Último juego y Leones Stats", href: "/" },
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
