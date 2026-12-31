export type DraftRivalId = "cardenales" | "tigres" | "aguilas" | "tiburones";

export interface DraftLeagueConstants {
  seasonLabel: string;
  sourceLabel: string;
  coverageLabel: string;
  gamesCount: number;
  pa: number;
  ab: number;
  ip: string;
  runs: number;
  earnedRuns: number;
  hits: number;
  hr: number;
  bb: number;
  hbp: number;
  so: number;
  metrics: ReadonlyArray<{
    key: string;
    value: string;
    note: string;
  }>;
  wobaWeights: string;
  officialClarifications: ReadonlyArray<string>;
}

export interface DraftTeamRanking {
  rank: number;
  teamId: number;
  teamName: string;
  shortName: string;
  abbr: string;
  isLeones?: boolean;
  grade: string;
  record: string;
  runDiff: string;
  caCp: string;
  ops: string;
  opsPlus: string;
  era: string;
  eraMinus: string;
  fip: string;
  whip: string;
  k9Bb9: string;
  svBs: string;
  picksSummary: string;
  focus: string;
  verdict: string;
}

export interface DraftCollectiveRow {
  team: string;
  isLeones?: boolean;
  isLeague?: boolean;
  record: string;
  diff: string;
  avg: string;
  obp: string;
  slg: string;
  ops: string;
  r: string;
  hr: string;
  era: string;
  whip: string;
  fip: string;
  kPct: string;
  bbPct: string;
  kBbPct: string;
  svBs: string;
  hld: string;
}

export interface DraftPickDelta {
  round: string;
  type: string;
  incoming: string;
  origin: string;
  posHand: string;
  stats: string;
  keyMetrics: string;
  outgoing: string;
  deltaNet: string;
  smallSample?: boolean;
}

export interface LeonesGapItem {
  number: string;
  title: string;
  summary: string;
}

export interface LeonesPitchingBalance {
  incomingLabel: string;
  incomingIp: string;
  incomingEra: string;
  incomingEraMinus: string;
  incomingWhip: string;
  incomingFip: string;
  incomingKPct: string;
  incomingBbPct: string;
  incomingKBbPct: string;
  incomingHr: string;
  outgoingLabel: string;
  outgoingIp: string;
  outgoingEra: string;
  outgoingWhip: string;
  outgoingFip: string;
  outgoingKPct: string;
  outgoingBbPct: string;
  outgoingKBbPct: string;
  deltaEra: string;
  deltaWhip: string;
  deltaFip: string;
  deltaIp: string;
  vsTeamEra: string;
  vsTeamFip: string;
}

export interface LeonesPickDetail {
  round: string;
  player: string;
  meta: string;
  statsLine: string;
  roleRead: string;
  splits: string;
  smallSample?: boolean;
}

export interface TeranValdezMetricRow {
  metric: string;
  teran: string;
  valdez: string;
  delta: string;
  highlight?: "positive" | "negative" | "neutral";
}

export interface MendozaInfieldRow {
  player: string;
  pos: string;
  pa: number;
  avg: string;
  obp: string;
  slg: string;
  ops: string;
  woba: string;
  opsPlus: string;
  kPct: string;
  bbPct: string;
  deltaOps: string;
  isBase?: boolean;
}

export interface LeonesReconfigRole {
  slot: string;
  players: string;
  detail: string;
}

export interface LeonesVsRivalPlan {
  rivalId: DraftRivalId;
  teamId: number;
  rivalName: string;
  rivalRecord: string;
  gameLog: {
    birlingmair: string;
    tinoco: string;
    teran: string;
    mendoza: string;
  };
  planBullets: ReadonlyArray<string>;
}

export interface RivalAnalysis {
  id: DraftRivalId;
  teamId: number;
  teamName: string;
  shortName: string;
  abbr: string;
  record: string;
  standingLabel: string;
  grade: string;
  draftRank: number;
  strengths: string;
  weaknesses: string;
  picks: ReadonlyArray<DraftPickDelta>;
  improvements: ReadonlyArray<string>;
  leonesAlerts: ReadonlyArray<{
    player: string;
    splits: string;
    vsLeones: string;
    danger?: boolean;
  }>;
  exploitableGaps: ReadonlyArray<string>;
}

export const DRAFT_2026_CONSTANTS: DraftLeagueConstants = {
  seasonLabel: "LVBP 2026-2027 (temporada regular completa)",
  sourceLabel: "MLB Stats API (sportId=17, leagueId=135, season=2026, gameType=R)",
  coverageLabel:
    "18/18 escogidos (100%), 10/11 sustituidos en API + verificación documental de Ángel Obando (0.0 IP), 2 cupos libres de importado (Cardenales R2/R3) y 2 pases en R4 (Tigres y Tiburones).",
  gamesCount: 448,
  pa: 18021,
  ab: 15519,
  ip: "3,919.0",
  runs: 2754,
  earnedRuns: 2450,
  hits: 4486,
  hr: 498,
  bb: 1935,
  hbp: 307,
  so: 2991,
  metrics: [
    { key: "lgAVG", value: ".2891", note: "Referencia redondeada .289" },
    { key: "lgOBP", value: ".3753", note: "Referencia redondeada .375" },
    { key: "lgSLG", value: ".4486", note: "Referencia redondeada .449" },
    { key: "lgOPS", value: ".8239", note: "Referencia redondeada .824" },
    { key: "lgERA", value: "5.626", note: "Referencia redondeada 5.63" },
    { key: "lgWHIP", value: "1.638", note: "Referencia redondeada 1.64" },
    { key: "lgK% / lgBB%", value: "16.6% / 10.74%", note: "K-BB% de liga: 5.9%" },
    { key: "FIP_raw_league", value: "1.842", note: "(13×HR + 3×(BB + HBP) − 2×SO) / IP" },
    { key: "FIP_constant", value: "3.785", note: "lgERA − FIP_raw_league" },
    { key: "wOBA_scale", value: "1.3132", note: "Pesos lineales calibrados a lgOBP 2026-2027" },
  ],
  wobaWeights:
    "uBB=0.7222 · HBP=0.7485 · 1B=0.9192 · 2B=1.3132 · 3B=1.6677 · HR=2.1667 (Método Tango calibrado)",
  officialClarifications: [
    "Kevin Valdez (ID 703936, Leones del Caracas — no Kelvin).",
    "Leam Méndez (ID 801461, Cardenales de Lara — no Liam).",
    "Carlos Pérez (ID 656024, C — equipo de origen: Bravos de Margarita).",
    "Alexi Amarista (ID 506560, IF — equipo de origen: Bravos de Margarita, no Caribes).",
    "Felipe Vázquez (ID 553878, PZ — registrado así en API; reportado como Felipe Rivero, Navegantes del Magallanes).",
    "Ángel Obando (sustituido por Leones en R2): no se reportó desde Nicaragua por motivos personales/familiares (0.0 IP en 2026-2027).",
  ],
};

export const DRAFT_RANKING_2026: ReadonlyArray<DraftTeamRanking> = [
  {
    rank: 1,
    teamId: 692,
    teamName: "Águilas del Zulia",
    shortName: "Águilas",
    abbr: "ZUL",
    grade: "A+",
    record: "29–27 (.518)",
    runDiff: "+27",
    caCp: "345 / 318",
    ops: ".817",
    opsPlus: "98.8",
    era: "5.01",
    eraMinus: "89.1",
    fip: "5.46",
    whip: "1.63",
    k9Bb9: "7.05 / 4.83",
    svBs: "13 / 12",
    picksSummary: "Gabriel González (OF), Leonard García (PZ), Eliézer Alfonzo Jr. (C), Darién Núñez (PZ)",
    focus: "Inyectar poder real al lineup + relevo zurdo de ponches",
    verdict:
      "Partiendo del mejor pitcheo de la liga (ERA 5.01), resolvieron sus dos brechas reales con dos bates por encima de 1.020 OPS (19 HR, .450+ OBP, +150 OPS+) y dos relevistas zurdos que dispararon su ponche y control (García FIP 3.17, ΔK-BB% +26.4 pp; Núñez ΔWHIP -0.45).",
  },
  {
    rank: 2,
    teamId: 695,
    teamName: "Leones del Caracas",
    shortName: "Leones",
    abbr: "CAR",
    isLeones: true,
    grade: "A",
    record: "31–25 (.554)",
    runDiff: "+60",
    caCp: "378 / 318",
    ops: ".866",
    opsPlus: "109.9",
    era: "5.36",
    eraMinus: "95.3",
    fip: "5.61",
    whip: "1.59",
    k9Bb9: "7.41 / 4.35",
    svBs: "8 / 11",
    picksSummary: "Reid Birlingmair (PD), Jesús Tinoco (PD), Saúl Terán (PD), Carlos Mendoza (IF)",
    focus: "Reconstruir el bullpen + contacto/disciplina en el cuadro",
    verdict:
      "Dueños de la mejor ofensiva (OPS .866, 378 R), blindaron su staff con 3 lanzadores de ganancia neta inmediata (Birlingmair ERA 2.08, Tinoco FIP 2.81 / K% 32.2% [MP], Terán ΔERA -4.06) y coronaron R4 con Carlos Mendoza (OBP .473 / OPS .947 / K% 6.5%) por un brazo de 11.12 ERA.",
  },
  {
    rank: 3,
    teamId: 693,
    teamName: "Cardenales de Lara",
    shortName: "Cardenales",
    abbr: "LAR",
    grade: "A-",
    record: "33–23 (.589)",
    runDiff: "+29",
    caCp: "356 / 327",
    ops: ".812",
    opsPlus: "97.7",
    era: "5.32",
    eraMinus: "94.6",
    fip: "5.15",
    whip: "1.59",
    k9Bb9: "6.63 / 3.99",
    svBs: "12 / 18",
    picksSummary: "Felipe Vázquez (PZ), Yorvin Pantoja (PZ), Alexi Amarista (IF), Herlis Rodríguez (OF)",
    focus: "Blindar relevo zurdo de cierre + bateo de contacto",
    verdict:
      "Aprovecharon dos cupos libres de importado sin ceder talento. Vázquez (ERA 3.00 / WHIP 0.97 / 8 SV) y Pantoja (ERA 2.73 / 12 HLD) apagaron la crisis de 18 BS. Sumaron contacto/defensa (Amarista .329, Rodríguez OBP .400 / 14 SB), pero dejaron corto el poder (6 HR combinados).",
  },
  {
    rank: 4,
    teamId: 699,
    teamName: "Tigres de Aragua",
    shortName: "Tigres",
    abbr: "ARA",
    grade: "B+",
    record: "31–25 (.554)",
    runDiff: "+39",
    caCp: "351 / 312",
    ops: ".827",
    opsPlus: "100.6",
    era: "5.07",
    eraMinus: "90.1",
    fip: "5.56",
    whip: "1.52",
    k9Bb9: "5.95 / 4.12",
    svBs: "14 / 21",
    picksSummary: "Rougned Odor (IF), Enderson Franco (PD), Gabriel Rincones Jr. (OF), Pasó",
    focus: "Maximizar poder ofensivo zurdo (descuidó el cierre)",
    verdict:
      "Se llevaron al mejor bate individual (Odor: OPS 1.097 / 13 HR) y a Rincones Jr. (OPS .986), pero no atacaron su emergencia real: peor K/9 de la liga (5.95) y 21 BS. Franco (FIP 6.03 / WHIP 1.86) y pasar en R4 dejan el cierre vulnerable.",
  },
  {
    rank: 5,
    teamId: 698,
    teamName: "Tiburones de La Guaira",
    shortName: "Tiburones",
    abbr: "LAG",
    grade: "B-",
    record: "29–27 (.518)",
    runDiff: "-8",
    caCp: "346 / 354",
    ops: ".808",
    opsPlus: "96.0",
    era: "5.91",
    eraMinus: "105.0",
    fip: "5.99",
    whip: "1.64",
    k9Bb9: "6.90 / 4.70",
    svBs: "12 / 9",
    picksSummary: "Alfonso Hernández (PZ), Gabriel Ynoa (PD), Carlos Pérez (C), Pasó",
    focus: "Rescatar un pitcheo castigado + receptor con poder",
    verdict:
      "Tres movidas individuales buenas (Hernández ERA 2.73, Ynoa ΔFIP -7.29 [MP: 11.1 IP], Pérez 14 HR / OPS .932), pero insuficientes para el tamaño del hueco: único clasificado con dif. negativo (-8), peor pitcheo (ERA 5.91 / 73 HR) y peor OBP (.365), pasando en R4.",
  },
];

export const ROUND_ROBIN_OUTLOOK: ReadonlyArray<{ title: string; body: string }> = [
  {
    title: "Triple empate real en la cima",
    body: "El Draft cierra la brecha entre Cardenales, Leones y Águilas. Lara ahora protege ventajas en los últimos tres innings; Caracas redujo su volatilidad de relevo sin perder poder; Zulia sumó pólvora para el mejor staff del torneo (racha W9).",
  },
  {
    title: "Tigres como amenaza de tiroteos cortos",
    body: "Con Odor y Rincones Jr., Aragua puede anotar racimos ante cualquier abridor derecho, pero su supervivencia dependerá de cuánto oculte un bullpen que perdió 21 ventajas en ronda regular.",
  },
  {
    title: "Tiburones a contracorriente",
    body: "Para meterse entre los dos finalistas, La Guaira necesitará que Ynoa sostenga en 30+ innings lo mostrado en 11.1 y que Hernández y Pérez carguen con un equipo de diferencial -8 y 73 HR recibidos.",
  },
];

export const LEONES_COLLECTIVE_TABLE: ReadonlyArray<DraftCollectiveRow> = [
  {
    team: "Leones (2.º)",
    isLeones: true,
    record: "31-25 (.554)",
    diff: "+60",
    avg: ".299",
    obp: ".387",
    slg: ".479",
    ops: ".866",
    r: "378",
    hr: "64",
    era: "5.36",
    whip: "1.59",
    fip: "5.61",
    kPct: "18.3%",
    bbPct: "10.7%",
    kBbPct: "7.6%",
    svBs: "8 / 11",
    hld: "36",
  },
  {
    team: "Cardenales (1.º)",
    record: "33-23 (.589)",
    diff: "+29",
    avg: ".290",
    obp: ".383",
    slg: ".429",
    ops: ".812",
    r: "356",
    hr: "52",
    era: "5.32",
    whip: "1.59",
    fip: "5.15",
    kPct: "16.3%",
    bbPct: "9.8%",
    kBbPct: "6.5%",
    svBs: "12 / 18",
    hld: "45",
  },
  {
    team: "Tigres (3.º)",
    record: "31-25 (.554)",
    diff: "+39",
    avg: ".289",
    obp: ".373",
    slg: ".454",
    ops: ".827",
    r: "351",
    hr: "70",
    era: "5.07",
    whip: "1.52",
    fip: "5.56",
    kPct: "14.8%",
    bbPct: "10.2%",
    kBbPct: "4.5%",
    svBs: "14 / 21",
    hld: "40",
  },
  {
    team: "Águilas (4.º)",
    record: "29-27 (.518)",
    diff: "+27",
    avg: ".290",
    obp: ".382",
    slg: ".435",
    ops: ".817",
    r: "345",
    hr: "55",
    era: "5.01",
    whip: "1.63",
    fip: "5.46",
    kPct: "17.0%",
    bbPct: "11.6%",
    kBbPct: "5.4%",
    svBs: "13 / 12",
    hld: "43",
  },
  {
    team: "Tiburones (5.º)",
    record: "29-27 (.518)",
    diff: "-8",
    avg: ".292",
    obp: ".365",
    slg: ".443",
    ops: ".808",
    r: "346",
    hr: "52",
    era: "5.91",
    whip: "1.64",
    fip: "5.99",
    kPct: "16.8%",
    bbPct: "11.4%",
    kBbPct: "5.3%",
    svBs: "12 / 9",
    hld: "49",
  },
  {
    team: "Promedio Liga",
    isLeague: true,
    record: "—",
    diff: "—",
    avg: ".289",
    obp: ".375",
    slg: ".449",
    ops: ".824",
    r: "344",
    hr: "62",
    era: "5.63",
    whip: "1.64",
    fip: "5.63",
    kPct: "16.6%",
    bbPct: "10.7%",
    kBbPct: "5.9%",
    svBs: "—",
    hld: "—",
  },
];

export const LEONES_GAPS_2026: ReadonlyArray<LeonesGapItem> = [
  {
    number: "01",
    title: "Bullpen frágil y cierre inestable",
    summary:
      "Peor total de salvamentos de la LVBP (8 SV / 11 BS, 42.1% de conversión) y 67 HR permitidos. Detrás de Gudiño (1.85 ERA), Ricardo Rodríguez (3.57), Wikelman González (2.76) y Sandy Gaston (3.38), la caída hacia Alzolay (6.65), Steven Pérez (7.48 FIP), Curvelo (6.92), Arias (8.18) y Anraku (8.10) fue abrupta.",
  },
  {
    number: "02",
    title: "Poca profundidad en la rotación abridora",
    summary:
      "Detrás de Font (4.99 ERA), Swanson (2.78), Suárez (4.18) y Palacios (4.18), fallaron Kent (6.30), Wilkel Hernández (7.92), Leal (6.75), Kevin Valdez (9.00) y Cole Ayers (11.12), sumado a la ausencia total de Ángel Obando (0.0 IP desde Nicaragua).",
  },
  {
    number: "03",
    title: "Vacío de contacto y embasado en la intermedia",
    summary:
      "El lineup lideró la liga (.866 OPS) con Bericoto (1.106), Sosa (.968, 15 HR), Cedeño (.961), Soto (.961), Antúnez (.938), Briceño (.928) y Pereda (1.057), pero Tovar (.552 OPS), Gleyber Torres (.609) y Bonaci (.661) quedaron muy por debajo de la media.",
  },
];

export const LEONES_PICKS_2026: ReadonlyArray<DraftPickDelta> = [
  {
    round: "R1",
    type: "Adición",
    incoming: "Reid Birlingmair",
    origin: "Magallanes",
    posHand: "PD",
    stats: "30.1 IP (32 G / 0 GS), 2.08 ERA",
    keyMetrics: "37.0 ERA-, 4.11 FIP, 1.32 WHIP, 1 HR",
    outgoing: "Cupo extra (adición pura)",
    deltaNet: "-3.28 ERA vs equipo (5.36)",
  },
  {
    round: "R2",
    type: "Sustitución",
    incoming: "Jesús Tinoco",
    origin: "Magallanes",
    posHand: "PD",
    stats: "13.1 IP [MP] (12 G / 2 GS), 3.38 ERA",
    keyMetrics: "60.1 ERA-, 2.81 FIP, 32.2% K%, 25.4% K-BB%",
    outgoing: "Ángel Obando (0.0 IP [MP])",
    deltaNet: "Ganancia neta pura (+13.1 IP)",
    smallSample: true,
  },
  {
    round: "R3",
    type: "Sustitución",
    incoming: "Saúl Terán",
    origin: "Caribes",
    posHand: "PD",
    stats: "23.2 IP (27 G / 0 GS), 4.94 ERA",
    keyMetrics: "4.93 FIP, 1.69 WHIP, 0.76 HR/9",
    outgoing: "Kevin Valdez (PD, 13.0 IP [MP], 9.00 ERA)",
    deltaNet: "-4.06 ERA · -2.09 FIP · +10.67 IP",
    smallSample: true,
  },
  {
    round: "R4",
    type: "Sustitución",
    incoming: "Carlos Mendoza",
    origin: "Caribes",
    posHand: "INF/2B (Z/D)",
    stats: "201 PA, .333/.473/.474 (.947 OPS)",
    keyMetrics: ".438 wOBA, 131.7 OPS+, 6.5% K%, 16.9% BB%",
    outgoing: "Cole Ayers (PD, 5.2 IP [MP], 11.12 ERA)",
    deltaNet: "Elimina 11.12 ERA · +0.395 OPS vs Tovar",
    smallSample: true,
  },
];

export const LEONES_PITCHING_BALANCE: LeonesPitchingBalance = {
  incomingLabel: "3 brazos añadidos (Birlingmair + Tinoco + Terán)",
  incomingIp: "67.33 IP",
  incomingEra: "3.34",
  incomingEraMinus: "59.4",
  incomingWhip: "1.49",
  incomingFip: "4.14",
  incomingKPct: "19.9%",
  incomingBbPct: "9.8%",
  incomingKBbPct: "10.1%",
  incomingHr: "4 HR",
  outgoingLabel: "2 brazos cortados con actividad (Valdez + Ayers)",
  outgoingIp: "18.67 IP",
  outgoingEra: "9.64",
  outgoingWhip: "1.87",
  outgoingFip: "6.62",
  outgoingKPct: "15.2%",
  outgoingBbPct: "13.0%",
  outgoingKBbPct: "2.2%",
  deltaEra: "-6.30 ERA",
  deltaWhip: "-0.39 WHIP",
  deltaFip: "-2.48 FIP",
  deltaIp: "+48.66 IP",
  vsTeamEra: "-2.02 vs equipo (5.36)",
  vsTeamFip: "-1.47 vs equipo (5.61)",
};

export const LEONES_PICK_DETAILS: ReadonlyArray<LeonesPickDetail> = [
  {
    round: "R1",
    player: "Reid Birlingmair (PD, 30 años, Magallanes)",
    meta: "32 G / 0 GS · 1-0, 1 SV (2 Opp), 4 HLD",
    statsLine: "30.1 IP · 2.08 ERA · 1.32 WHIP · 4.11 FIP · 14.0% K% · 7.8% BB% · 0.30 HR/9 (1 HR) · GO/AO 0.53",
    roleRead:
      "No abrió ningún juego (0 GS). Relevista de alto volumen que evitó el daño largo (1 HR en 129 bateadores). Aunque regrese hacia su FIP (4.11), sigue 1.50 carreras por debajo del FIP colectivo de Leones (5.61).",
    splits:
      "Derechos (20.1 IP): .237/.318/.329 (.647 OPS, 1.28 WHIP, 1 HR). Zurdos [MP: 10.0 IP]: .300/.333/.400 (.733 OPS, 1.40 WHIP, 0 HR, 7 K / 2 BB).",
  },
  {
    round: "R2",
    player: "Jesús Tinoco (PD, 31 años, Magallanes) por Ángel Obando",
    meta: "12 G / 2 GS · 1-1, 0 SV, 0 HLD · Muestra pequeña [MP]",
    statsLine: "13.1 IP · 3.38 ERA · 1.50 WHIP · 2.81 FIP · 32.2% K% · 6.8% BB% · 25.4% K-BB% · 12.83 K/9 · GO/AO 1.50",
    roleRead:
      "Ganancia neta pura desde 0.0 IP. Mejor indicador de dominio entre los tres brazos (25.4% K-BB% y FIP 2.81). Sus roletazos reducen riesgo de HR y sus 2 aperturas dan flexibilidad multi-inning.",
    splits:
      "Zurdos [MP: 3.2 IP]: 8 K en 18 BF (.267/.389/.267, .656 OPS, 0 HR, 1.91 WHIP). Derechos [MP: 9.2 IP]: .324/.317/.432 (.749 OPS, 1.34 WHIP, 11 K / 1 BB).",
    smallSample: true,
  },
  {
    round: "R3",
    player: "Saúl Terán (PD, 24 años, Caribes) por Kevin Valdez",
    meta: "27 G / 0 GS · 5/7 SV, 6 HLD",
    statsLine: "23.2 IP · 4.94 ERA · 1.69 WHIP · 4.93 FIP · 20.4% K% · 13.9% BB% · 0.76 HR/9 (2 HR)",
    roleRead:
      "Aunque mantiene el WHIP de Valdez (1.69) y da más boletos (+3.0 pts), reduce drásticamente el daño largo (HR/9 baja de 2.08 a 0.76) y aporta valor situacional enorme contra zurdos.",
    splits:
      "Contra zurdos (14.0 IP): .220/.333/.220 (.553 OPS, 0 HR, 13 K, 9 BB, 1.43 WHIP, GO/AO 1.25). Contra derechos [MP: 9.1 IP]: .333/.417/.548 (.965 OPS, 2 HR, 2.14 WHIP).",
  },
  {
    round: "R4",
    player: "Carlos Mendoza (INF/2B, 27 años, B:Z / T:D, Caribes) por Cole Ayers",
    meta: "48 G · 201 PA (156 AB) · 5 SB (2 CS)",
    statsLine: ".333 AVG · .473 OBP · .474 SLG · .947 OPS · .438 wOBA · 131.7 OPS+ · ISO .141 · 8 2B, 1 3B, 4 HR · 34 BB / 13 SO",
    roleRead:
      "Elimina a Cole Ayers (5.2 IP [MP], 11.12 ERA, 2.29 WHIP, -10.8% K-BB%) y resuelve la intermedia. Supera al promedio de liga en +0.123 OPS y +0.098 OBP.",
    splits:
      "Sin necesidad de pelotón. Zurdos (36 PA): .385/.528/.615 (1.143 OPS, 6 BB, 3 K, 1 HR). Derechos (165 PA): .323/.461/.446 (.907 OPS, 28 BB, 10 K, 3 HR).",
  },
];

export const TERAN_VS_VALDEZ_ROWS: ReadonlyArray<TeranValdezMetricRow> = [
  { metric: "Rol / Salidas", teran: "27 G / 0 GS (5/7 SV, 6 HLD)", valdez: "4 G / 4 GS", delta: "Relevo setup vs abridor corto", highlight: "neutral" },
  { metric: "Innings (IP)", teran: "23.2 (23.67)", valdez: "13.0 [MP]", delta: "+10.67 IP", highlight: "positive" },
  { metric: "ERA", teran: "4.94", valdez: "9.00", delta: "-4.06", highlight: "positive" },
  { metric: "FIP", teran: "4.93", valdez: "7.02", delta: "-2.09", highlight: "positive" },
  { metric: "WHIP", teran: "1.69", valdez: "1.69", delta: "0.00", highlight: "neutral" },
  { metric: "K%", teran: "20.4%", valdez: "18.8%", delta: "+1.6 pts", highlight: "positive" },
  { metric: "BB%", teran: "13.9%", valdez: "10.9%", delta: "+3.0 pts (peor)", highlight: "negative" },
  { metric: "K-BB%", teran: "6.5%", valdez: "7.9%", delta: "-1.4 pts", highlight: "negative" },
  { metric: "ERA-", teran: "87.8", valdez: "160.0", delta: "-72.2 pts", highlight: "positive" },
  { metric: "HR/9", teran: "0.76 (2 HR)", valdez: "2.08 (3 HR)", delta: "-1.32 HR/9", highlight: "positive" },
];

export const MENDOZA_VS_INFIELD_ROWS: ReadonlyArray<MendozaInfieldRow> = [
  {
    player: "Carlos Mendoza",
    pos: "2B",
    pa: 201,
    avg: ".333",
    obp: ".473",
    slg: ".474",
    ops: ".947",
    woba: ".438",
    opsPlus: "131.7",
    kPct: "6.5%",
    bbPct: "16.9%",
    deltaOps: "Base",
    isBase: true,
  },
  {
    player: "Liván Soto",
    pos: "SS",
    pa: 134,
    avg: ".366",
    obp: ".470",
    slg: ".491",
    ops: ".961",
    woba: ".440",
    opsPlus: "134.7",
    kPct: "6.7%",
    bbPct: "15.7%",
    deltaOps: "-0.014",
  },
  {
    player: "Brainer Bonaci",
    pos: "SS",
    pa: 92,
    avg: ".227",
    obp: ".341",
    slg: ".320",
    ops: ".661",
    woba: ".314",
    opsPlus: "62.2",
    kPct: "21.7%",
    bbPct: "13.0%",
    deltaOps: "+0.286",
  },
  {
    player: "Gleyber Torres",
    pos: "2B",
    pa: 64,
    avg: ".185",
    obp: ".313",
    slg: ".296",
    ops: ".609",
    woba: ".288",
    opsPlus: "49.4",
    kPct: "14.1%",
    bbPct: "15.6%",
    deltaOps: "+0.338",
  },
  {
    player: "Wilfredo Tovar",
    pos: "2B",
    pa: 163,
    avg: ".221",
    obp: ".281",
    slg: ".271",
    ops: ".552",
    woba: ".256",
    opsPlus: "35.3",
    kPct: "12.9%",
    bbPct: "7.4%",
    deltaOps: "+0.395",
  },
];

export const LEONES_ROTATION_PROJECTED: ReadonlyArray<LeonesReconfigRole> = [
  {
    slot: "1.º",
    players: "Wilmer Font",
    detail: "39.2 IP, 4.99 ERA, 5.60 FIP, 13.7% K-BB% — caballo de batalla (vigilar sus 8 HR permitidos).",
  },
  {
    slot: "2.º",
    players: "Nic Swanson",
    detail: "22.2 IP, 2.78 ERA, 4.84 FIP, 1.15 WHIP — brazo con mejores resultados recientes entre abridores.",
  },
  {
    slot: "3.º",
    players: "Albert Suárez",
    detail: "23.2 IP, 4.18 ERA, 5.64 FIP, 1.31 WHIP — veteranía para juegos de presión.",
  },
  {
    slot: "4.º",
    players: "Luis Palacios",
    detail: "23.2 IP, 4.18 ERA, 5.98 FIP, 1.65 WHIP — único abridor zurdo regular (gatillo rápido por su 9.4% K%).",
  },
  {
    slot: "5.º",
    players: "Van Scoyoc / Leal / Apertura corta",
    detail: "Connor Van Scoyoc (27.2 IP, 5.20 ERA, 3.3% BB%) o Erick Leal (16.0 IP, 6.75 ERA, 4.97 FIP), alternando apertura corta con Tinoco (2 GS) + Birlingmair o Eduardo Figueroa (14.2 IP [MP], 1.23 ERA).",
  },
];

export const LEONES_BULLPEN_PROJECTED: ReadonlyArray<LeonesReconfigRole> = [
  {
    slot: "6.º / Apagafuegos",
    players: "Reid Birlingmair · Eduardo Figueroa · Ricardo Rodríguez",
    detail: "Birlingmair (2.08 ERA, 0.30 HR/9), Figueroa (1.23 ERA [MP], 3.85 FIP) y Rodríguez (3.57 ERA, 3.1% BB%, 6 HLD).",
  },
  {
    slot: "Situacional vs. zurdos",
    players: "Saúl Terán",
    detail: "7.º/8.º inning ante bates zurdos (.553 OPS, 0 HR en 14.0 IP). Evitar tandas de derechos (.965 OPS).",
  },
  {
    slot: "Alta palanca (7.º/8.º)",
    players: "Jesús Tinoco · Wikelman González · Dale Stanavich",
    detail: "Tinoco (32.2% K%, 2.81 FIP), González (2.76 ERA, 2.81 FIP, 0 HR) y Stanavich (PZ, 29.4% K% si controla el 14.1% BB%).",
  },
  {
    slot: "Cierre (9.º inning)",
    players: "Norwith Gudiño · Sandy Gaston",
    detail: "Gudiño (1.85 ERA, 3.21 FIP, 1.11 WHIP) y Gaston (3.38 ERA, 32.8% K%, 5 SV), con Tinoco como respaldo inmediato.",
  },
];

export const LEONES_INFIELD_NOTES: ReadonlyArray<string> = [
  "Tándem de embasado: Liván Soto (.470 OBP, 6.7% K%) y Carlos Mendoza (.473 OBP, 6.5% K%) alimentando a Bericoto (.475 OBP, .631 SLG), Sosa (15 HR, .603 SLG) y Cedeño (.961 OPS).",
  "Profundidad de banca: libera a Wilfredo Tovar (.552 OPS) y Gleyber Torres (.609 OPS en 64 PA) como variantes defensivas.",
  "Desgaste rival: con 16.9% BB% y 6.5% K%, obliga a los bullpens contrarios a lanzar en cuenta adversa.",
  "Saca de alta presión a Alzolay (6.65 ERA), Steven Pérez (7.48 FIP), Curvelo (6.92 ERA), Arias (8.18 ERA) y Anraku (8.10 ERA).",
];

export const LEONES_VS_RIVALS_2026: ReadonlyArray<LeonesVsRivalPlan> = [
  {
    rivalId: "cardenales",
    teamId: 693,
    rivalName: "Cardenales de Lara",
    rivalRecord: "33-23, 1.º",
    gameLog: {
      birlingmair: "3.67 IP [MP] (4 G) · 0.00 ERA · 1.91 WHIP · 4.06 FIP · 1 K / 1 BB",
      tinoco: "2.33 IP [MP] (2 G/1 GS) · 3.86 ERA · 2.14 WHIP · 4.64 FIP · 2 K / 2 BB",
      teran: "2.33 IP [MP] (4 G) · 7.71 ERA · 3.00 WHIP · 7.21 FIP · 2 K / 4 BB",
      mendoza: "27 PA (7 G) · .167/.444/.167 (.611 OPS) · 3 H · 7 BB / 2 HBP / 2 K · 2 SB",
    },
    planBullets: [
      "No sentar a Carlos Mendoza contra los zurdos Felipe Vázquez ni Yorvin Pantoja: bateó 1.143 OPS vs zurdos (36 PA) y logró .444 OBP ante Lara.",
      "Uso quirúrgico de Saúl Terán frente al bloque zurdo (Amarista y Herlis Rodríguez): respaldo .553 OPS vs zurdos, pero gancho corto por sus 4 BB en 2.33 IP [MP] ante Lara.",
      "Atacar en innings 1–6 antes de Pantoja/Vázquez, usar a Birlingmair (0.00 ERA en 3.67 IP [MP]) en el medio, reservar Tinoco/Gudiño/Gaston para cerrar y vigilar las 67 SB larenses (67/91).",
    ],
  },
  {
    rivalId: "tigres",
    teamId: 699,
    rivalName: "Tigres de Aragua",
    rivalRecord: "31-25, 3.º",
    gameLog: {
      birlingmair: "5.67 IP [MP] (6 G) · 1.59 ERA · 1.06 WHIP · 2.55 FIP · 5 K / 0 BB",
      tinoco: "2.00 IP [MP] (2 G) · 4.50 ERA · 1.00 WHIP · 7.28 FIP · 3 K / 0 BB (1 HR)",
      teran: "2.00 IP [MP] (2 G) · 0.00 ERA · 0.00 WHIP · 2.78 FIP · 1 K / 0 BB",
      mendoza: "28 PA (6 G) · .333/.429/.500 (.929 OPS) · 8 H (2 2B, 1 3B) · 3 BB / 1 K",
    },
    planBullets: [
      "Evitar a Rougned Odor (1.234 OPS vs derechos, 1.290 OPS vs Leones) y Gabriel Rincones Jr. (.986 OPS) ante lanzadores derechos en cierres apretados: Odor cae -0.400 OPS contra zurdos (.834).",
      "Usar a Terán (0.00 ERA / 0.00 WHIP en 2.00 IP [MP] vs Tigres) o Stanavich / Palacios frente a esa dupla zurda.",
      "Birlingmair secó a Aragua (1.59 ERA, 1.06 WHIP, 5 K / 0 BB) y Mendoza bateó .929 OPS. Capitalizar cuando entre Enderson Franco (2.44 WHIP y 2 HR vs Leones en 5.33 IP [MP]).",
    ],
  },
  {
    rivalId: "aguilas",
    teamId: 692,
    rivalName: "Águilas del Zulia",
    rivalRecord: "29-27, 4.º",
    gameLog: {
      birlingmair: "6.00 IP [MP] (6 G) · 3.00 ERA · 1.17 WHIP · 5.62 FIP · 4 K / 2 BB (1 HR)",
      tinoco: "2.00 IP [MP] (2 G) · 4.50 ERA · 1.50 WHIP · 2.78 FIP · 1 K / 0 BB",
      teran: "2.67 IP [MP] (3 G) · 10.12 ERA · 2.25 WHIP · 5.66 FIP · 2 K / 3 BB",
      mendoza: "33 PA (8 G) · .444/.545/.667 (1.212 OPS) · 12 H (3 2B, 1 HR) · 5 BB / 2 K",
    },
    planBullets: [
      "Mantener a Saúl Terán lejos de Gabriel González y Eliézer Alfonzo Jr.: ante Zulia registró 10.12 ERA (2.25 WHIP, 2.67 IP [MP]), coherente con su .965 OPS ante derechos.",
      "Apoyarse en el pitcheo derecho de control y ponches (Birlingmair 3.00 ERA en 6.00 IP [MP], Tinoco 2.78 FIP, Wikelman González, Gudiño, Gaston).",
      "Extremar cautela con González (1.567 OPS vs zurdos en 30 PA; 1.189 OPS y 4 HR vs Leones) y explotar a Mendoza (1.212 OPS vs Zulia en 33 PA) ante Leonard García (.411 OBP vs derechos) y Darién Núñez.",
    ],
  },
  {
    rivalId: "tiburones",
    teamId: 698,
    rivalName: "Tiburones de La Guaira",
    rivalRecord: "29-27, 5.º",
    gameLog: {
      birlingmair: "3.67 IP [MP] (4 G) · 0.00 ERA · 0.27 WHIP · 2.69 FIP · 2 K / 0 BB",
      tinoco: "3.00 IP [MP] (2 G) · 3.00 ERA · 1.67 WHIP · 1.78 FIP · 6 K / 2 BB",
      teran: "3.33 IP [MP] (4 G) · 2.70 ERA · 1.50 WHIP · 4.68 FIP · 0 K / 1 BB",
      mendoza: "26 PA (7 G) · .235/.462/.294 (.756 OPS) · 4 H · 8 BB / 1 K · 6 RBI",
    },
    planBullets: [
      "Emparejamiento más favorable en el papel: los 3 brazos nuevos dominaron a Tiburones (Birlingmair 0.00 ERA / 0.27 WHIP; Tinoco 1.78 FIP, 6 K; Terán 2.70 ERA).",
      "Mendoza registró .462 OBP (8 BB / 1 K, 6 RBI) en 26 PA ante La Guaira.",
      "Castigar la propensión al cuadrangular de Alfonso Hernández (2 HR en 3.67 IP [MP] vs Leones) y del staff de 73 HR recibidos con Bericoto, Sosa y Cedeño, evitando boletos delante de Carlos Pérez (.930 OPS vs Leones).",
    ],
  },
];

export const LEONES_REVERSAL_NOTE =
  "En ronda regular los cuatro atormentaron a los propios Leones (Mendoza: 30 PA, .450/.600/.600, 1.200 OPS, 0 K; Tinoco: 4.0 IP [MP], 2.25 ERA, 0.28 FIP, 7 K / 0 BB; Terán: 4.67 IP [MP], 1.93 ERA, 3.36 FIP, 7 K; Birlingmair: 3.67 IP [MP], 4.91 ERA, 1 SV). Ahora juegan del lado capitalino.";

export const RIVALS_ANALYSIS_2026: ReadonlyArray<RivalAnalysis> = [
  {
    id: "cardenales",
    teamId: 693,
    teamName: "Cardenales de Lara",
    shortName: "Cardenales",
    abbr: "LAR",
    record: "33–23 (.589)",
    standingLabel: "1.º en ronda regular",
    grade: "A-",
    draftRank: 3,
    strengths:
      "Mejor récord de la temporada, mejor control del pitcheo entre los cinco (BB/9 3.99, 216 BB en 487.1 IP), menor tasa de jonrones permitidos (HR/9 0.90, 49 HR) y la alineación más difícil de ponchar de la liga (280 SO en 1,898 AB, OBP .383).",
    weaknesses:
      "Crisis severa en el cierre de juegos (12 SV / 18 BS, apenas 40.0% de efectividad) y falta de poder (52 HR, empatado con Tiburones como el más bajo de los cinco; SLG .429, OPS+ 97.7).",
    picks: [
      {
        round: "R1",
        type: "Adición",
        incoming: "Felipe Vázquez",
        origin: "Magallanes",
        posHand: "PZ (L/L)",
        stats: "31 G, 33.0 IP, 2–0, 8 SV, 1 BS, 3 HLD, ERA 3.00, WHIP 0.97, 35 K, 11 BB, 1 HR",
        keyMetrics: "FIP 3.51, K% 25.4%, BB% 8.0%, K-BB% +17.4 pp, ERA- 53.3",
        outgoing: "Adición pura",
        deltaNet: "+33.0 IP de élite (-2.63 ERA vs. liga)",
      },
      {
        round: "R2",
        type: "Sustitución",
        incoming: "Yorvin Pantoja",
        origin: "Caribes",
        posHand: "PZ (L/L)",
        stats: "30 G, 26.1 IP, 1–0, 1 SV, 1 BS, 12 HLD, ERA 2.73, WHIP 1.10, 22 K, 6 BB, 3 HR",
        keyMetrics: "FIP 4.39, K% 20.4%, BB% 5.6%, K-BB% +14.8 pp, ERA- 48.5",
        outgoing: "Cupo libre de importado",
        deltaNet: "+26.1 IP de calidad (-2.90 ERA vs. liga)",
      },
      {
        round: "R3",
        type: "Sustitución",
        incoming: "Alexi Amarista",
        origin: "Bravos",
        posHand: "IF (L/R)",
        stats: "54 G, 236 PA, .329/.381/.424 (.805 OPS), 14 2B, 2 HR, 28 RBI, 7/8 SB",
        keyMetrics: "wOBA .364, OPS+ 96.0, ISO .095, K% 9.7%, BB% 8.5%",
        outgoing: "Cupo libre de importado",
        deltaNet: "+236 PA de contacto (sin costo de baja)",
      },
      {
        round: "R4",
        type: "Sustitución",
        incoming: "Herlis Rodríguez",
        origin: "Caribes",
        posHand: "OF (L/L)",
        stats: "54 G, 242 PA, .301/.400/.437 (.837 OPS), 16 2B, 4 HR, 29 BB, 14/19 SB",
        keyMetrics: "wOBA .387, OPS+ 104.0, ISO .136, K% 19.0%, BB% 12.0%",
        outgoing: "Leam Méndez (PD, 12 G/3 GS, 20.2 IP, ERA 5.66, FIP 5.09, WHIP 1.45, K-BB% +7.4 pp)",
        deltaNet: "Bate zurdo sobre la media por brazo de relleno (ERA- 100.6)",
      },
    ],
    improvements: [
      "Vázquez y Pantoja suman 59.1 IP, 1.03 WHIP combinado, apenas 2 BS y 4 HR permitidos para resolver el 8vo y 9no inning.",
      "Los dos cupos libres de importado en R2 y R3 permitieron sumar tres piezas diarias sin debilitar el roster.",
      "Amarista aporta versatilidad defensiva y mínimo ponche (9.7%); Rodríguez eleva OBP (.400), defensa central y velocidad (14 SB).",
    ],
    leonesAlerts: [
      {
        player: "Felipe Vázquez (PZ)",
        splits: "Zurdos [MP: 4.1 IP]: .235/.381/.235 (OPS .616, WHIP 1.38) · Derechos (28.2 IP): .168/.248/.238 (OPS .486, WHIP 0.91).",
        vsLeones: "[MP: 3 G, 3.0 IP]: 5 H, 3 ER, 0 BB, 4 K (ERA 9.00, WHIP 1.67, FIP 1.12). Mala ERA por contacto oportuno, 0 HR y 28.6% K%.",
      },
      {
        player: "Yorvin Pantoja (PZ)",
        splits: "Zurdos [MP: 7.2 IP]: .214/.290/.250 (OPS .540, WHIP 1.04) · Derechos (18.1 IP): .236/.276/.403 (OPS .679, WHIP 1.15).",
        vsLeones: "[MP: 2 G, 1.67 IP]: 0 H, 0 ER, 1 BB, 0 K (ERA 0.00, WHIP 0.60, FIP 5.58).",
      },
      {
        player: "Alexi Amarista (IF)",
        splits: "Zurdos (49 PA): .310/.347/.405 (OPS .752) · Derechos (187 PA): .333/.390/.429 (OPS .819).",
        vsLeones: "8 G, 35 PA: 15 H, 4 2B, 2 BB, 4 K, .455/.486/.576 (OPS 1.061). Peligro real para el pitcheo melenudo.",
        danger: true,
      },
      {
        player: "Herlis Rodríguez (OF)",
        splits: "Zurdos (40 PA): .344/.475/.531 (OPS 1.006) · Derechos (202 PA): .293/.385/.420 (OPS .805).",
        vsLeones: "8 G, 35 PA: 4 H, 1 2B, 4 BB, 7 K, .133/.257/.167 (OPS .424). Dominado por Caracas en regular.",
      },
    ],
    exploitableGaps: [
      "Cero poder añadido: Amarista + Rodríguez combinaron apenas 6 HR en 478 PA. Lara sigue dependiendo de encadenar hits.",
      "Rotación sin adiciones ni ponche alto (K/9 6.63 colectivo): los bates de Leones (.479 SLG, 135 dobles) pueden hacer daño entre los innings 1 y 6 antes de Pantoja y Vázquez.",
    ],
  },
  {
    id: "tigres",
    teamId: 699,
    teamName: "Tigres de Aragua",
    shortName: "Tigres",
    abbr: "ARA",
    record: "31–25 (.554)",
    standingLabel: "3.º en ronda regular",
    grade: "B+",
    draftRank: 4,
    strengths:
      "Segundo mejor pitcheo en carreras limpias (ERA 5.07, ERA- 90.1) y mejor WHIP de toda la LVBP (1.52), acompañado de poder respetable (70 HR, el más alto entre los cinco clasificados).",
    weaknesses:
      "La peor tasa de ponches de toda la liga (K/9 5.95, apenas 332 K en 502.0 IP) y el bullpen con más salvamentos desperdiciados (14 SV / 21 BS, 40.0%). Su FIP (5.56) advierte dependencia fuerte de la defensa (+0.49 peor que ERA).",
    picks: [
      {
        round: "R1",
        type: "Adición",
        incoming: "Rougned Odor",
        origin: "Magallanes",
        posHand: "2B (L/R)",
        stats: "42 G, 180 PA, .324/.428/.669 (1.097 OPS), 12 2B, 13 HR, 40 RBI",
        keyMetrics: "wOBA .478, OPS+ 163.2, ISO .345, K% 16.1%, BB% 11.1%",
        outgoing: "Adición pura",
        deltaNet: "Mejor bate disponible del Draft (+63% sobre liga)",
      },
      {
        round: "R2",
        type: "Sustitución",
        incoming: "Enderson Franco",
        origin: "Magallanes",
        posHand: "PD (R/R)",
        stats: "23 G/4 GS, 28.0 IP, 0–1, 5 HLD, ERA 4.82, WHIP 1.86, BAA .325, 22 K, 14 BB, 5 HR",
        keyMetrics: "FIP 6.03, K% 16.8%, BB% 10.7%, K-BB% +6.1 pp, ERA- 85.7",
        outgoing: "Beau Philip [MP] (PD, 14 G, 11.0 IP, ERA 4.91, FIP 7.15, WHIP 1.18, K-BB% +8.7 pp)",
        deltaNet: "ΔERA -0.09 | ΔFIP -1.12 | ΔWHIP +0.68 | Δ(K-BB%) -2.6 pp",
        smallSample: true,
      },
      {
        round: "R3",
        type: "Sustitución",
        incoming: "Gabriel Rincones Jr.",
        origin: "Magallanes",
        posHand: "OF (L/R)",
        stats: "21 G, 72 PA, .322/.444/.542 (.986 OPS), 4 2B, 3 HR, 12 BB, 12 K",
        keyMetrics: "wOBA .447, OPS+ 139.1, ISO .220, K% 16.7%, BB% 16.7%",
        outgoing: "Zach Willeman (PD, 24 G, 22.0 IP, ERA 5.73, FIP 7.38, WHIP 1.55, K% 6.3%, K-BB% -4.2 pp)",
        deltaNet: "Alta ganancia neta: bate zurdo de OPS .986 por brazo de 6.3% K%",
      },
      {
        round: "R4",
        type: "Sustitución",
        incoming: "Pasó (sin selección)",
        origin: "—",
        posHand: "—",
        stats: "—",
        keyMetrics: "—",
        outgoing: "—",
        deltaNet: "Cupo desperdiciado sin reforzar el bullpen",
      },
    ],
    improvements: [
      "Odor convierte el medio del lineup bengalí en la mayor amenaza contra derechos del Round Robin (13 HR en 42 G, .428 OBP).",
      "Rincones Jr. suma otro bate zurdo paciente (16.7% BB%) y con fuerza (ISO .220) por un brazo ineficiente como Willeman (6 K en 22.0 IP).",
      "Enderson Franco aporta innings de relevo largo, pero su WHIP 1.86 y FIP 6.03 no resuelven el 8vo y 9no inning.",
    ],
    leonesAlerts: [
      {
        player: "Rougned Odor (2B)",
        splits: "Zurdos (60 PA): .275/.383/.451 (OPS .834) · Derechos (120 PA): .351/.450/.784 (OPS 1.234, 11 HR).",
        vsLeones: "6 G, 29 PA: 8 H, 3 2B, 2 HR, 8 RBI, 7 BB, .364/.517/.773 (OPS 1.290). Alerta máxima ante derechos.",
        danger: true,
      },
      {
        player: "Gabriel Rincones Jr. (OF)",
        splits: "Zurdos [MP: 12 PA]: .417/.417/.583 (OPS 1.000) · Derechos (60 PA): .298/.450/.532 (OPS .982, 3 HR).",
        vsLeones: "4 G, 16 PA: 6 H, 1 HBP, 3 K, .400/.438/.400 (OPS .838).",
      },
      {
        player: "Enderson Franco (PD)",
        splits: "Zurdos [MP: 10.0 IP]: .300/.349/.325 (OPS .674, WHIP 1.50) · Derechos (17.2 IP): .338/.420/.571 (OPS .991, 5 HR, WHIP 2.09).",
        vsLeones: "[MP: 4 G/1 GS, 5.33 IP]: 10 H, 5 ER, 2 HR, 3 BB, 6 K (ERA 8.44, WHIP 2.44, FIP 8.10).",
      },
    ],
    exploitableGaps: [
      "Bullpen sin cerrador de élite ni ponches: salieron del Draft sin brazo dominante (21 BS y K/9 5.95) y pasaron en R4.",
      "Ventaja clara para bates derechos de Leones cuando entre Enderson Franco (.991 OPS permitido vs derechos). Mantener el juego cerrado al 7mo y atacar el relevo intermedio.",
    ],
  },
  {
    id: "aguilas",
    teamId: 692,
    teamName: "Águilas del Zulia",
    shortName: "Águilas",
    abbr: "ZUL",
    record: "29–27 (.518)",
    standingLabel: "4.º en ronda regular (racha W9)",
    grade: "A+",
    draftRank: 1,
    strengths:
      "Mejor ERA colectiva de toda la LVBP (5.01, ERA- 89.1), buen control de jonrones (HR/9 0.99), balance sólido en cierre (13 SV / 12 BS) y cierre embalado con 9 victorias consecutivas.",
    weaknesses:
      "Peor control del pitcheo entre los cinco clasificados (BB/9 4.83, 263 BB en 490.0 IP) y ofensiva por debajo del promedio de liga (OPS .817, OPS+ 98.8, SLG .435, 55 HR).",
    picks: [
      {
        round: "R1",
        type: "Adición",
        incoming: "Gabriel González",
        origin: "Caribes",
        posHand: "RF (R/R)",
        stats: "55 G, 252 PA, .344/.450/.617 (1.067 OPS), 16 2B, 13 HR, 48 RBI, 31 BB",
        keyMetrics: "wOBA .475, OPS+ 157.4, ISO .273, K% 13.5%, BB% 12.3%",
        outgoing: "Adición pura",
        deltaNet: "Impacto MVP: +252 PA de bateo total en esquinas",
      },
      {
        round: "R2",
        type: "Sustitución",
        incoming: "Leonard García",
        origin: "Caribes",
        posHand: "PZ (L/L)",
        stats: "24 G, 18.0 IP, 1–0, 5 HLD, ERA 4.50, WHIP 1.72, 24 K, 4 BB, 1 HR",
        keyMetrics: "FIP 3.17, K% 27.6%, BB% 4.6%, K-BB% +23.0 pp, ERA- 80.0",
        outgoing: "Nick Fanti [MP] (PZ, 13 G, 12.0 IP, ERA 1.50, FIP 6.12, WHIP 1.67, K-BB% -3.4 pp)",
        deltaNet: "ΔERA +3.00 | ΔFIP -2.95 | ΔWHIP +0.05 | Δ(K-BB%) +26.4 pp",
        smallSample: true,
      },
      {
        round: "R3",
        type: "Sustitución",
        incoming: "Eliézer Alfonzo Jr.",
        origin: "Magallanes",
        posHand: "C (S/R)",
        stats: "33 G, 140 PA, .342/.443/.581 (1.024 OPS), 6 2B, 2 3B, 6 HR, 23 RBI",
        keyMetrics: "wOBA .456, OPS+ 147.6, ISO .239, K% 7.9%, BB% 13.6%",
        outgoing: "Ángelo Cabral [MP] (PD, 9 G/1 GS, 11.2 IP, ERA 3.09, FIP 3.53, WHIP 1.54, K-BB% +7.7 pp)",
        deltaNet: "Mejora explosiva en receptoría (+47% sobre liga)",
        smallSample: true,
      },
      {
        round: "R4",
        type: "Sustitución",
        incoming: "Darién Núñez",
        origin: "Bravos",
        posHand: "PZ (L/L)",
        stats: "23 G, 20.1 IP, 0–3, 2 BS, 6 HLD, ERA 3.98, WHIP 1.52, 20 K, 12 BB, 1 HR",
        keyMetrics: "FIP 4.67, K% 20.4%, BB% 12.2%, K-BB% +8.2 pp, ERA- 70.7",
        outgoing: "Clay Helvey [MP] (PD, 14 G, 11.2 IP, ERA 5.40, FIP 4.38, WHIP 1.97, BB% 17.2%, K-BB% +5.2 pp)",
        deltaNet: "ΔERA -1.42 | ΔFIP +0.29 | ΔWHIP -0.45 | Δ(K-BB%) +3.0 pp",
        smallSample: true,
      },
    ],
    improvements: [
      "González + Alfonzo Jr. promediaron juntos OPS 1.052, 19 HR y más boletos que ponches (50 BB vs. 45 K).",
      "Leonard García es un robo de R2: FIP 3.17 y K-BB% +23.0 pp (+26.4 pp sobre Fanti), corrigiendo boletos de raíz.",
      "Darién Núñez añade un segundo zurdo confiable, limpiando el tráfico de Clay Helvey (WHIP 1.97).",
    ],
    leonesAlerts: [
      {
        player: "Gabriel González (RF)",
        splits: "Zurdos (30 PA): .458/.567/1.000 (OPS 1.567, 4 HR) · Derechos (222 PA): .330/.434/.568 (OPS 1.002, 9 HR).",
        vsLeones: "8 G, 34 PA: 10 H, 3 2B, 4 HR, 7 RBI, .323/.382/.806 (OPS 1.189). Destruyó al pitcheo melenudo.",
        danger: true,
      },
      {
        player: "Eliézer Alfonzo Jr. (C)",
        splits: "Zurdos (34 PA): .448/.529/.724 (OPS 1.253) · Derechos (106 PA): .307/.415/.534 (OPS .949).",
        vsLeones: "6 G, 28 PA: 9 H, 2 HR, 9 R, 7 RBI, 5 BB, 2 K, .391/.500/.826 (OPS 1.326).",
        danger: true,
      },
      {
        player: "Leonard García (PZ)",
        splits: "Zurdos [MP: 6.2 IP]: .296/.387/.333 (OPS .720, WHIP 1.35) · Derechos [MP: 11.0 IP]: .365/.411/.519 (OPS .930, WHIP 2.00).",
        vsLeones: "[MP: 3 G, 3.0 IP]: 5 H, 3 ER, 1 HR, 0 BB, 5 K (ERA 9.00, FIP 5.78, K% 33.3%).",
      },
      {
        player: "Darién Núñez (PZ)",
        splits: "Zurdos [MP: 7.0 IP]: .276/.400/.310 (OPS .710, WHIP 1.86) · Derechos (13.0 IP): .212/.328/.327 (OPS .655, WHIP 1.38).",
        vsLeones: "[MP: 3 G, 2.67 IP]: 3 H, 4 R (2 ER), 0 HR, 1 BB, 2 K (ERA 6.75, WHIP 1.50, FIP 4.53).",
      },
    ],
    exploitableGaps: [
      "Vulnerabilidad de ambos zurdos nuevos ante derechos/tráfico: García permitió .365 AVG y WHIP 2.00 vs derechos; Núñez otorgó 12.2% BB%.",
      "Cautela máxima con González y Alfonzo Jr. (6 HR y 1.250+ OPS combinados vs Leones) y atacar la falta de control base de Zulia (BB/9 4.83).",
    ],
  },
  {
    id: "tiburones",
    teamId: 698,
    teamName: "Tiburones de La Guaira",
    shortName: "Tiburones",
    abbr: "LAG",
    record: "29–27 (.518)",
    standingLabel: "5.º en ronda regular",
    grade: "B-",
    draftRank: 5,
    strengths:
      "Cierre sólido en relación de salvamentos (12 SV / 9 BS, mejor porcentaje entre los cinco con 57.1%) y disciplina en contacto (310 ponches al bate, 2.º más bajo de los cinco).",
    weaknesses:
      "Único clasificado con diferencial negativo (-8), peor pitcheo entre los cinco (ERA 5.91, ERA- 105.0, FIP 5.99, 73 HR permitidos — peor de la LVBP) y ofensiva menos paciente (OBP .365, OPS .808, OPS+ 96.0, 204 BB — última de la liga).",
    picks: [
      {
        round: "R1",
        type: "Adición",
        incoming: "Alfonso Hernández",
        origin: "Bravos",
        posHand: "PZ (L/L)",
        stats: "17 G/4 GS, 29.2 IP, 2–0, 2 HLD, ERA 2.73, WHIP 1.15, 31 K, 10 BB, 4 HR",
        keyMetrics: "FIP 4.66, K% 26.3%, BB% 8.5%, K-BB% +17.8 pp, ERA- 48.5",
        outgoing: "Adición pura",
        deltaNet: "+29.2 IP versátiles (-2.90 ERA vs. liga)",
      },
      {
        round: "R2",
        type: "Sustitución",
        incoming: "Gabriel Ynoa",
        origin: "Magallanes",
        posHand: "PD (R/R)",
        stats: "[MP] 3 G/3 GS, 11.1 IP, 1–1, ERA 3.18, WHIP 0.88, BAA .175, 7 K, 3 BB, 1 HR",
        keyMetrics: "FIP 4.49, K% 16.3%, BB% 7.0%, K-BB% +9.3 pp, ERA- 56.5",
        outgoing: "Triston McKenzie [MP] (PD, 2 G/2 GS, 3.0 IP, ERA 3.00, FIP 11.78, WHIP 2.33, BB% 31.2%, K-BB% -18.7 pp)",
        deltaNet: "ΔERA +0.18 | ΔFIP -7.29 | ΔWHIP -1.45 | Δ(K-BB%) +28.0 pp",
        smallSample: true,
      },
      {
        round: "R3",
        type: "Sustitución",
        incoming: "Carlos Pérez",
        origin: "Bravos",
        posHand: "C (R/R)",
        stats: "52 G, 221 PA, .300/.357/.575 (.932 OPS), 11 2B, 14 HR, 34 RBI",
        keyMetrics: "wOBA .410, OPS+ 123.3, ISO .275, K% 7.7%, BB% 7.7%",
        outgoing: "Leonardo Taveras [MP] (PD, 1 G, 1.0 IP, 0 ER, 1 K, 0 BB, FIP 1.78)",
        deltaNet: "Bate diario de 14 HR por brazo de 1 inning",
        smallSample: true,
      },
      {
        round: "R4",
        type: "Sustitución",
        incoming: "Pasó (sin selección)",
        origin: "—",
        posHand: "—",
        stats: "—",
        keyMetrics: "—",
        outgoing: "—",
        deltaNet: "Oportunidad perdida ante un staff de ERA 5.91",
      },
    ],
    improvements: [
      "Alfonso Hernández aporta 4 inicios y relevos largos/medios con WHIP 1.15 y K-BB% +17.8 pp para estabilizar el puente.",
      "Gabriel Ynoa mejora drásticamente respecto al descontrol de McKenzie (FIP 11.78, 5 BB en 3.0 IP), aunque en muestra pequeña (11.1 IP) y poco ponche (16.3%).",
      "Carlos Pérez resuelve el poder (14 HR en 52 G con apenas 7.7% K%) para la parte media.",
    ],
    leonesAlerts: [
      {
        player: "Alfonso Hernández (PZ)",
        splits: "Zurdos [MP: 7.1 IP]: .250/.296/.375 (OPS .671, WHIP 0.95) · Derechos (22.0 IP): .231/.308/.397 (OPS .705, WHIP 1.23).",
        vsLeones: "[MP: 2 G/1 GS, 3.67 IP]: 3 H, 2 ER, 2 HR, 0 BB, 1 K (ERA 4.91, WHIP 0.82, FIP 10.33).",
      },
      {
        player: "Gabriel Ynoa (PD)",
        splits: "Zurdos [MP: 4.0 IP]: .143/.250/.286 (OPS .536, WHIP 1.00) · Derechos [MP: 7.1 IP]: .192/.222/.308 (OPS .530, WHIP 0.82).",
        vsLeones: "No enfrentó a Leones en 2026-2027 (3.0 IP ante Tigres con FIP 7.12 y 3.1 IP ante Tiburones).",
      },
      {
        player: "Carlos Pérez (C)",
        splits: "Zurdos (37 PA): .265/.324/.529 (OPS .853, 3 HR) · Derechos (184 PA): .307/.364/.584 (OPS .948, 11 HR).",
        vsLeones: "8 G, 32 PA: 8 H, 3 2B, 2 HR, 5 RBI, 3 BB, 2 K, .276/.344/.586 (OPS .930).",
        danger: true,
      },
    ],
    exploitableGaps: [
      "Pitcheo corto y propenso al jonrón: pasar en R4 con ERA 5.91, 73 HR permitidos y un abridor nuevo de 11.1 IP deja a La Guaira expuesta en 16 juegos en 20 días.",
      "La Guaira es el equipo que menos boletos negocia (204) y Pérez no cambia esa tendencia (7.7% BB%). Con el bullpen melenudo reforzado, atacar la zona de strike maximiza outs.",
    ],
  },
];
