export interface CalendarGameResult {
  isCompleted: boolean;
  status: string; // "Final", "Completed", etc.
  homeScore: number;
  awayScore: number;
  caracasScore: number;
  opponentScore: number;
  won: boolean;
  innings?: number;
  // Campos de manejo de excepciones y dobles juegos
  isPostponed?: boolean;
  isSuspended?: boolean;
  postponedReason?: string;
  rescheduledToDate?: string;
  rescheduledFromDate?: string;
  isDoubleHeader?: boolean;
  gameNumber?: number; // 1 o 2
  note?: string;
}

export interface DoubleHeaderGameEntry {
  gamePk: number;
  gameNumber: number;
  timeDisplay?: string;
  isHome: boolean;
  result: CalendarGameResult;
}

export interface CalendarGameEvent {
  uid: string;
  date: string; // "YYYY-MM-DD"
  dayOfWeek: number; // 0=Dom, 1=Lun, ..., 6=Sáb
  dayNumber: number; // 1-31
  month: number; // 1-12
  year: number; // 2026
  summary: string;
  isHome: boolean; // true = Blanco (Casa), false = Dorado (Visita)
  opponentId: number;
  opponentName: string;
  opponentAbbr: string;
  opponentLogo: string;
  stadiumName: string;
  city: string;
  timeDisplay: string; // "7:00 PM" o "Hora por confirmar"
  isTimePending: boolean;
  transmission: string; // "Televen", "IVC", "Por confirmar", etc.
  rawDescription?: string;
  result?: CalendarGameResult;
  // Soporte para múltiples juegos en una misma fecha (dobles carteleras)
  isDoubleHeader?: boolean;
  doubleHeaderGames?: DoubleHeaderGameEntry[];
}

export interface MonthCalendarData {
  year: number;
  month: number; // 1-12
  monthName: string; // "Octubre", "Noviembre", "Diciembre"
  totalGames: number;
  homeGames: number;
  awayGames: number;
  events: CalendarGameEvent[];
}

export interface CalendarApiResponse {
  season: string; // "2026-2027"
  totalGames: number;
  homeGames: number;
  awayGames: number;
  months: MonthCalendarData[];
  events: CalendarGameEvent[];
  lastUpdated: string;
}

export interface FullCalendarGame {
  gameId: string;
  date: string;
  time: string;
  awayTeamId: number;
  awayTeamName: string;
  awayTeamAbbr: string;
  homeTeamId: number;
  homeTeamName: string;
  homeTeamAbbr: string;
  stadium: string;
  city: string;
  isCaracasGame: boolean;
  isExhibition?: boolean;
  phase?: "regular" | "wildcard_playin" | "round_robin" | "final";
  isIfNecessary?: boolean;
  seriesLabel?: string;
  seriesNote?: string;
}
