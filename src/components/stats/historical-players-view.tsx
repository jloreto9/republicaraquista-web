"use client";

import React, { useState, useEffect, useRef } from "react";
import { Search, Loader2, User, Calendar, MapPin, BarChart3, Trophy } from "lucide-react";
import { HISTORICAL_SEASONS, formatSeason, getTeam } from "@/lib/constants";
import { BattingStats, PitchingStats } from "@/types/sports";
import {
  BattingSeasonTable,
  ColumnView,
  ColumnViewToggle,
  formatRate3,
  PitchingSeasonTable,
  PlusStatsLegend,
} from "@/components/stats/splits/player-general-stats-card";

interface HistoricalPlayerSummary {
  player_id: string;
  full_name: string | null;
  birth_date: string | null;
  birth_city: string | null;
  birth_state: string | null;
  birth_country: string | null;
  bats: string | null;
  throws: string | null;
  height: string | null;
  weight: string | null;
  position: string | null;
  first_season: string | null;
  last_season: string | null;
}

interface HistoricalPlayerDetail {
  player: HistoricalPlayerSummary;
  batting: Array<Record<string, unknown>>;
  pitching: Array<Record<string, unknown>>;
  fielding: Array<Record<string, unknown>>;
  mlb: Array<Record<string, unknown>>;
  gamelogs: Array<Record<string, unknown>>;
  splits: Array<Record<string, unknown>>;
  vs: Array<Record<string, unknown>>;
}

type DetailTab = "batting" | "pitching" | "fielding" | "mlb" | "gamelogs" | "splits";

const PHASE_LABEL: Record<string, string> = {
  "09": "Regular",
  "08": "Round Robin",
  "03": "Playoff",
  "02": "Comodín",
  "01": "Semifinal",
  "00": "Final",
};

const PHASE_ORDER = ["09", "02", "03", "08", "01", "00"] as const;

const PHASE_SECTION_TITLE: Record<string, string> = {
  "09": "Temporada Regular",
  "02": "Comodín",
  "03": "Playoff",
  "08": "Round Robin",
  "01": "Semifinal",
  "00": "Serie Final",
};

const NAME_CONNECTORS = new Set(["de", "del", "la", "las", "los", "san"]);
const NAME_SUFFIXES = new Set(["jr", "jr.", "sr", "sr.", "ii", "iii", "iv"]);

function formatShortPlayerName(fullName: string | null | undefined): string {
  const raw = (fullName || "").trim();
  if (!raw) return "";
  const tokens = raw
    .split(/\s+/)
    .filter((t) => {
      const low = t.toLowerCase();
      return !NAME_CONNECTORS.has(low) && !NAME_SUFFIXES.has(low);
    });
  if (tokens.length <= 2) return tokens.join(" ") || raw;
  return `${tokens[0]} ${tokens[2]}`;
}

function groupRowsByPhase(rows: Array<Record<string, unknown>>) {
  const buckets = new Map<string, Array<Record<string, unknown>>>();
  const seen = new Set<string>();
  for (const r of rows) {
    const phase = String(r.phase ?? "09").trim() || "09";
    const teamRaw = String(r.team_code ?? "").trim();
    const teamClean = teamRaw.replace(/[^\p{L}\p{N}]/gu, "");
    const pos = String(r.pos ?? "").trim();
    const dedupeKey = `${String(r.season ?? "")}|${teamClean}|${phase}|${pos}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    const list = buckets.get(phase) ?? [];
    list.push({ ...r, team_code: teamClean || teamRaw });
    buckets.set(phase, list);
  }
  const ordered: Array<{ phase: string; title: string; rows: Array<Record<string, unknown>> }> = [];
  for (const ph of PHASE_ORDER) {
    const list = buckets.get(ph);
    if (list && list.length > 0) {
      ordered.push({ phase: ph, title: PHASE_SECTION_TITLE[ph] || ph, rows: list });
      buckets.delete(ph);
    }
  }
  for (const [ph, list] of buckets.entries()) {
    if (list.length > 0) {
      ordered.push({ phase: ph, title: PHASE_SECTION_TITLE[ph] || ph, rows: list });
    }
  }
  return ordered;
}

const HIST_TO_ACTIVE_ABBR: Record<string, { id: number; abbr: string; name: string }> = {
  LEO: { id: 695, abbr: "CAR", name: "Leones del Caracas" },
  CAR: { id: 695, abbr: "CAR", name: "Leones del Caracas" },
  MAG: { id: 696, abbr: "MAG", name: "Navegantes del Magallanes" },
  TIB: { id: 698, abbr: "LAG", name: "Tiburones de La Guaira" },
  LAG: { id: 698, abbr: "LAG", name: "Tiburones de La Guaira" },
  TIG: { id: 699, abbr: "ARA", name: "Tigres de Aragua" },
  ARA: { id: 699, abbr: "ARA", name: "Tigres de Aragua" },
  CDL: { id: 693, abbr: "LAR", name: "Cardenales de Lara" },
  LAR: { id: 693, abbr: "LAR", name: "Cardenales de Lara" },
  AGU: { id: 692, abbr: "ZUL", name: "Águilas del Zulia" },
  ZUL: { id: 692, abbr: "ZUL", name: "Águilas del Zulia" },
  ANZ: { id: 694, abbr: "ORI", name: "Caribes de Anzoátegui" },
  ORI: { id: 694, abbr: "ORI", name: "Caribes de Anzoátegui" },
  BRA: { id: 697, abbr: "MAR", name: "Bravos de Margarita" },
  MAR: { id: 697, abbr: "MAR", name: "Bravos de Margarita" },
};

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function resolveHistTeam(rawTeam: unknown) {
  const clean = String(rawTeam ?? "").replace(/[^\p{L}\p{N}]/gu, "").toUpperCase();
  const mapped = HIST_TO_ACTIVE_ABBR[clean];
  if (mapped) {
    const team = getTeam(mapped.id);
    return {
      teamId: mapped.id,
      teamAbbr: mapped.abbr,
      teamName: mapped.name,
      teamLogo: team?.logoUrl || "",
    };
  }
  return {
    teamId: 0,
    teamAbbr: clean || "—",
    teamName: clean || "LVBP",
    teamLogo: "",
  };
}

function toHistoricalBattingStats(r: Record<string, unknown>, playerName: string): BattingStats {
  const t = resolveHistTeam(r.team_code);
  const ab = num(r.ab);
  const h = num(r.h);
  const doubles = num(r.doubles);
  const triples = num(r.triples);
  const hr = num(r.hr);
  const bb = num(r.bb);
  const hbp = num(r.hbp);
  const sf = num(r.sf);
  const sh = num(r.sh);
  const so = num(r.so);
  const pa = num(r.pa) || ab + bb + hbp + sf + sh;
  const avg = r.avg !== null && r.avg !== undefined ? num(r.avg) : ab > 0 ? h / ab : 0;
  const obpDen = ab + bb + hbp + sf;
  const obp = r.obp !== null && r.obp !== undefined ? num(r.obp) : obpDen > 0 ? (h + bb + hbp) / obpDen : 0;
  const tb = num(r.tb) || h + doubles + 2 * triples + 3 * hr;
  const slg = r.slg !== null && r.slg !== undefined ? num(r.slg) : ab > 0 ? tb / ab : 0;
  const ops = r.ops !== null && r.ops !== undefined ? num(r.ops) : obp + slg;
  const iso = Math.max(0, slg - avg);
  const babipDen = ab - so - hr + sf;
  const babip = r.babip !== null && r.babip !== undefined ? num(r.babip) : babipDen > 0 ? (h - hr) / babipDen : 0;

  return {
    playerId: 0,
    playerName,
    playerAvatar: "",
    teamId: t.teamId,
    teamName: t.teamName,
    teamAbbr: t.teamAbbr,
    teamLogo: t.teamLogo,
    games: num(r.g),
    atBats: ab,
    plateAppearances: pa,
    pa,
    runs: num(r.r),
    hits: h,
    doubles,
    triples,
    homeRuns: hr,
    rbi: num(r.rbi),
    walks: bb,
    strikeouts: so,
    stolenBases: num(r.sb),
    caughtStealing: num(r.cs),
    gidp: num(r.gdp),
    hbp,
    sf,
    sh,
    avg,
    obp,
    slg,
    ops,
    iso,
    babip,
  };
}

function sumBattingTotals(items: BattingStats[]): BattingStats | null {
  if (items.length === 0) return null;
  let games = 0, ab = 0, pa = 0, runs = 0, hits = 0, doubles = 0, triples = 0, hr = 0, rbi = 0, bb = 0, so = 0, sb = 0, cs = 0, hbp = 0, sf = 0, sh = 0;
  for (const s of items) {
    games += s.games; ab += s.atBats; pa += s.plateAppearances ?? s.pa ?? 0;
    runs += s.runs; hits += s.hits; doubles += s.doubles; triples += s.triples;
    hr += s.homeRuns; rbi += s.rbi; bb += s.walks; so += s.strikeouts;
    sb += s.stolenBases; cs += s.caughtStealing; hbp += s.hbp ?? 0; sf += s.sf ?? 0; sh += s.sh ?? 0;
  }
  const singles = hits - doubles - triples - hr;
  const tb = singles + 2 * doubles + 3 * triples + 4 * hr;
  const avg = ab > 0 ? hits / ab : 0;
  const obpDen = ab + bb + hbp + sf;
  const obp = obpDen > 0 ? (hits + bb + hbp) / obpDen : 0;
  const slg = ab > 0 ? tb / ab : 0;
  const ops = obp + slg;
  const iso = Math.max(0, slg - avg);
  const babipDen = ab - so - hr + sf;
  const babip = babipDen > 0 ? (hits - hr) / babipDen : 0;
  return {
    playerId: 0, playerName: "", playerAvatar: "", teamId: 0, teamName: "LVBP", teamAbbr: "LVBP", teamLogo: "",
    games, atBats: ab, plateAppearances: pa, pa, runs, hits, doubles, triples, homeRuns: hr, rbi, walks: bb,
    strikeouts: so, stolenBases: sb, caughtStealing: cs, hbp, sf, sh, avg, obp, slg, ops, iso, babip,
  };
}

function toHistoricalPitchingStats(r: Record<string, unknown>, playerName: string): PitchingStats {
  const t = resolveHistTeam(r.team_code);
  const outs = num(r.outs);
  const ip = outs / 3;
  const h = num(r.h);
  const er = num(r.er);
  const bb = num(r.bb);
  const so = num(r.so);
  const hr = num(r.hr);
  const hbp = num(r.hbp);
  const era = r.era !== null && r.era !== undefined ? num(r.era) : ip > 0 ? (er * 9) / ip : 0;
  const whip = r.whip !== null && r.whip !== undefined ? num(r.whip) : ip > 0 ? (bb + h) / ip : 0;
  const kPer9 = ip > 0 ? (so * 9) / ip : 0;
  const bbPer9 = ip > 0 ? (bb * 9) / ip : 0;
  const kToBb = bb > 0 ? so / bb : so;
  const fip = ip > 0 ? (13 * hr + 3 * (bb + hbp) - 2 * so) / ip + 3.2 : undefined;

  return {
    playerId: 0,
    playerName,
    playerAvatar: "",
    teamId: t.teamId,
    teamName: t.teamName,
    teamAbbr: t.teamAbbr,
    teamLogo: t.teamLogo,
    games: num(r.g),
    gamesStarted: num(r.gs),
    inningsPitched: ip,
    inningsDisplay: String(r.ip_str ?? `${Math.floor(outs / 3)}.${outs % 3}`),
    hits: h,
    runs: num(r.r),
    earnedRuns: er,
    walks: bb,
    strikeouts: so,
    homeRuns: hr,
    hbp,
    era,
    whip,
    kPer9,
    bbPer9,
    kToBb,
    saves: num(r.sv),
    wins: num(r.w),
    losses: num(r.l),
    fip,
  };
}

function sumPitchingTotals(items: PitchingStats[]): PitchingStats | null {
  if (items.length === 0) return null;
  let games = 0, gs = 0, totalOuts = 0, hits = 0, runs = 0, er = 0, bb = 0, so = 0, hr = 0, hbp = 0, sv = 0, w = 0, l = 0;
  for (const s of items) {
    games += s.games; gs += s.gamesStarted;
    const parts = String(s.inningsDisplay || "0.0").split(".");
    totalOuts += num(parts[0]) * 3 + num(parts[1] || 0);
    hits += s.hits; runs += s.runs; er += s.earnedRuns; bb += s.walks; so += s.strikeouts;
    hr += s.homeRuns; hbp += s.hbp ?? 0; sv += s.saves ?? 0; w += s.wins ?? 0; l += s.losses ?? 0;
  }
  const ip = totalOuts / 3;
  return {
    playerId: 0, playerName: "", playerAvatar: "", teamId: 0, teamName: "LVBP", teamAbbr: "LVBP", teamLogo: "",
    games, gamesStarted: gs, inningsPitched: ip, inningsDisplay: `${Math.floor(totalOuts / 3)}.${totalOuts % 3}`,
    hits, runs, earnedRuns: er, walks: bb, strikeouts: so, homeRuns: hr, hbp,
    era: ip > 0 ? (er * 9) / ip : 0,
    whip: ip > 0 ? (bb + hits) / ip : 0,
    kPer9: ip > 0 ? (so * 9) / ip : 0,
    bbPer9: ip > 0 ? (bb * 9) / ip : 0,
    kToBb: bb > 0 ? so / bb : so,
    fip: ip > 0 ? (13 * hr + 3 * (bb + hbp) - 2 * so) / ip + 3.2 : undefined,
    saves: sv, wins: w, losses: l,
  };
}

function fmtVal(v: unknown, digits?: number): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof digits === "number") {
    const n = Number(v);
    if (Number.isFinite(n)) {
      const s = n.toFixed(digits);
      return digits === 3 && n < 1 ? s.replace(/^0/, "") : s;
    }
  }
  return String(v);
}

export function HistoricalPlayersView({ initialPlayerId }: { initialPlayerId?: string }) {
  const [query, setQuery] = useState("");
  const [seasonFilter, setSeasonFilter] = useState("");
  const [results, setResults] = useState<HistoricalPlayerSummary[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(initialPlayerId ?? null);
  const [detail, setDetail] = useState<HistoricalPlayerDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>("batting");
  const [columnView, setColumnView] = useState<ColumnView>("all");
  const [photoFailed, setPhotoFailed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingList(true);
      setListError(null);
      try {
        const qs = new URLSearchParams({ limit: "30", offset: "0", v: "2" });
        if (query.trim()) qs.set("q", query.trim());
        if (seasonFilter) qs.set("season", seasonFilter);
        const res = await fetch(`/api/history/players?${qs.toString()}`, {
          signal: controller.signal,
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error || "No se pudo consultar el archivo histórico");
        }
        const cleanItems = (json.items || []).filter(
          (item: HistoricalPlayerSummary) =>
            !/^\d+$/.test(String(item.full_name || item.player_id || "").trim())
        );
        setResults(cleanItems);
        if (!selectedId && cleanItems.length > 0 && !initialPlayerId) {
          setSelectedId(cleanItems[0].player_id);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setListError(err instanceof Error ? err.message : "Error de conexión");
        }
      } finally {
        setLoadingList(false);
      }
    }, 250);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query, seasonFilter, initialPlayerId, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    setLoadingDetail(true);
    setDetailError(null);
    setPhotoFailed(false);
    fetch(`/api/history/players/${encodeURIComponent(selectedId)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error || "No se pudo cargar el jugador");
        }
        setDetail(json);
        if ((json.batting?.length || 0) > 0) setActiveTab("batting");
        else if ((json.pitching?.length || 0) > 0) setActiveTab("pitching");
        else if ((json.mlb?.length || 0) > 0) setActiveTab("mlb");
        else setActiveTab("batting");
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          setDetailError(err instanceof Error ? err.message : "Error al cargar ficha");
        }
      })
      .finally(() => setLoadingDetail(false));

    return () => controller.abort();
  }, [selectedId]);

  const p = detail?.player;

  return (
    <div className="space-y-5">
      {/* Barra de Búsqueda Histórica con Autocompletado */}
      <div className="rounded-xl bg-[#0D152B] border border-[#1E2B4D] p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div ref={searchRef} className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Buscar pelotero histórico por nombre (ej. Baudilio, Vitico, Cabrera, Vizquel)..."
            className="w-full pl-9 pr-9 py-2 rounded-lg bg-[#070B19] border border-[#1E2B4D] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#FDB827]/60"
          />
          {loadingList && (
            <Loader2 className="w-4 h-4 animate-spin text-[#FDB827] absolute right-3 top-1/2 -translate-y-1/2" />
          )}

          {searchOpen && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl bg-[#0D152B] border border-[#1E2B4D] shadow-2xl overflow-hidden">
              {listError ? (
                <div className="p-3 text-xs text-rose-400">{listError}</div>
              ) : results.length === 0 && !loadingList ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  No se encontraron peloteros con ese criterio.
                </div>
              ) : (
                <div className="divide-y divide-[#1E2B4D]/70 max-h-80 overflow-y-auto">
                  {results.map((item) => {
                    const active = item.player_id === selectedId;
                    return (
                      <button
                        key={item.player_id}
                        type="button"
                        onClick={() => {
                          setSelectedId(item.player_id);
                          setSearchOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 transition-colors cursor-pointer ${
                          active
                            ? "bg-[#152347] border-l-2 border-[#FDB827]"
                            : "hover:bg-[#111C38]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-100 truncate">
                            {formatShortPlayerName(item.full_name) || item.player_id}
                          </span>
                          <span className="text-[11px] font-mono text-[#FDB827] shrink-0">
                            {item.position || "—"}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                          <span>
                            {item.first_season || "?"} – {item.last_season || "?"}
                          </span>
                          <span>{item.birth_country || ""}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 bg-[#070B19] border border-[#1E2B4D] rounded-lg px-3 py-2">
          <Calendar className="w-4 h-4 text-[#FDB827] shrink-0" />
          <select
            value={seasonFilter}
            onChange={(e) => {
              setSeasonFilter(e.target.value);
              setSearchOpen(true);
            }}
            aria-label="Filtrar por temporada histórica"
            className="bg-transparent text-xs font-mono font-bold text-slate-200 focus:outline-none cursor-pointer"
          >
            <option value="" className="bg-[#070B19]">Todas las temporadas (1946–2026)</option>
            {HISTORICAL_SEASONS.filter((y) => y <= 2025).map((yr) => {
              const code = yr === 1946 ? "1946" : formatSeason(yr);
              return (
                <option key={yr} value={code} className="bg-[#070B19]">
                  {code}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Ficha del Jugador Seleccionado (Ancho completo) */}
      <div className="rounded-xl bg-[#0D152B] border border-[#1E2B4D] p-4 sm:p-5 space-y-4">
          {loadingDetail && (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-400 font-mono">
              <Loader2 className="w-4 h-4 animate-spin text-[#FDB827]" />
              Cargando trayectoria histórica...
            </div>
          )}

          {detailError && (
            <div className="p-4 text-xs text-rose-400">{detailError}</div>
          )}

          {!loadingDetail && !detailError && p && (
            <>
              {/* Cabecera Bio */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#1E2B4D]">
                <div className="flex items-start gap-3.5">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#070B19] border border-[#1E2B4D] shrink-0 flex items-center justify-center">
                    {!photoFailed ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/history/players/${encodeURIComponent(p.player_id)}/photo`}
                        alt={formatShortPlayerName(p.full_name) || "Jugador"}
                        className="w-full h-full object-cover object-top"
                        onError={() => setPhotoFailed(true)}
                      />
                    ) : (
                      <User className="w-6 h-6 text-[#FDB827]" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-lg sm:text-xl font-bold text-slate-100">
                        {formatShortPlayerName(p.full_name) || "Jugador"}
                      </h2>
                      {p.position && (
                        <span className="px-2 py-0.5 rounded bg-[#070B19] border border-[#1E2B4D] text-xs font-mono text-[#FDB827]">
                          {p.position}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      {(p.birth_city || p.birth_country) && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-500" />
                          {[p.birth_city, p.birth_state, p.birth_country].filter(Boolean).join(", ")}
                        </span>
                      )}
                      {p.birth_date && <span>Nacimiento: {p.birth_date}</span>}
                      {(p.bats || p.throws) && (
                        <span>B/L: {p.bats || "—"} / {p.throws || "—"}</span>
                      )}
                      {(p.height || p.weight) && (
                        <span>{[p.height, p.weight].filter(Boolean).join(" • ")}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono text-xs text-slate-400">
                  <div className="text-slate-200 font-bold">
                    {p.first_season || "—"} → {p.last_season || "—"}
                  </div>
                </div>
              </div>

              {/* Pestañas de Trayectoria */}
              <div className="flex flex-wrap gap-1.5 border-b border-[#1E2B4D] pb-2">
                {[
                  { id: "batting" as DetailTab, label: `Bateo LVBP (${detail?.batting.length || 0})` },
                  { id: "pitching" as DetailTab, label: `Pitcheo LVBP (${detail?.pitching.length || 0})` },
                  { id: "fielding" as DetailTab, label: `Fildeo LVBP (${detail?.fielding.length || 0})` },
                  { id: "mlb" as DetailTab, label: `Grandes Ligas (${detail?.mlb.length || 0})` },
                  { id: "gamelogs" as DetailTab, label: `Bitácora (${detail?.gamelogs.length || 0})` },
                  { id: "splits" as DetailTab, label: `Splits / VS (${(detail?.splits.length || 0) + (detail?.vs.length || 0)})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === t.id
                        ? "bg-[#FDB827] text-[#070B19]"
                        : "bg-[#070B19] text-slate-300 border border-[#1E2B4D] hover:border-[#FDB827]/40"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Tab Bateo */}
              {activeTab === "batting" && (
                <div className="space-y-4">
                  {detail.batting.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4">Sin registros de bateo en LVBP.</p>
                  ) : (
                    groupRowsByPhase(detail.batting).map((section) => {
                      const adapted = section.rows.map((r) => ({
                        raw: r,
                        stats: toHistoricalBattingStats(r, formatShortPlayerName(p.full_name)),
                      }));
                      const totalRow = sumBattingTotals(adapted.map((a) => a.stats));
                      const distinctSeasons = new Set(section.rows.map((r) => String(r.season ?? ""))).size;
                      const isRegular = section.phase === "09";
                      return (
                        <div
                          key={section.phase}
                          className="rounded-xl bg-[#0D152B] border border-[#1E2B4D] overflow-hidden shadow-sm"
                        >
                          <div className="px-4 py-3 bg-[#070B19]/80 border-b border-[#1E2B4D] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2">
                              {isRegular ? (
                                <BarChart3 className="w-4 h-4 text-[#FDB827] shrink-0" />
                              ) : (
                                <Trophy className="w-4 h-4 text-[#FDB827] shrink-0" />
                              )}
                              <div>
                                <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono">
                                  {isRegular ? "Estadísticas Generales por Temporada" : section.title}
                                </h3>
                                <p className="text-[11px] text-slate-400">
                                  {isRegular
                                    ? "Temporada Regular LVBP (Historial completo) • Métricas tradicionales y avanzadas"
                                    : `${section.title} LVBP • Desempeño histórico por temporada`}
                                </p>
                              </div>
                            </div>
                            <ColumnViewToggle
                              columnView={columnView}
                              onChange={setColumnView}
                              ariaLabel={`Vista de columnas ${section.title}`}
                            />
                          </div>

                          {totalRow && (
                            <div className="px-4 py-2 bg-[#0A1124] border-b border-[#1E2B4D]/80 text-[11px] font-mono text-slate-300">
                              <span className="text-[#FDB827] font-semibold">
                                {isRegular ? "De por vida" : section.title} LVBP ({distinctSeasons} temp.)
                              </span>
                              {" • "}
                              {totalRow.games} JJ • {totalRow.hits} H • {totalRow.homeRuns} HR • {totalRow.rbi} CI •{" "}
                              {formatRate3(totalRow.avg)} AVG • {formatRate3(totalRow.ops)} OPS
                            </div>
                          )}

                          {isRegular && columnView !== "traditional" && <PlusStatsLegend isPitcher={false} />}

                          <BattingSeasonTable
                            rows={adapted.map((a, idx) => ({
                              key: `${String(a.raw.season)}-${String(a.raw.team_code)}-${idx}`,
                              label: String(a.raw.season ?? "—"),
                              stats: a.stats,
                            }))}
                            totalRow={totalRow}
                            totalLabel={`Total ${section.title} LVBP (${distinctSeasons} temp.)`}
                            columnView={columnView}
                            firstColumnHeader="TEMPORADA"
                          />
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Tab Pitcheo */}
              {activeTab === "pitching" && (
                <div className="space-y-4">
                  {detail.pitching.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4">Sin registros de pitcheo en LVBP.</p>
                  ) : (
                    groupRowsByPhase(detail.pitching).map((section) => {
                      const adapted = section.rows.map((r) => ({
                        raw: r,
                        stats: toHistoricalPitchingStats(r, formatShortPlayerName(p.full_name)),
                      }));
                      const totalRow = sumPitchingTotals(adapted.map((a) => a.stats));
                      const distinctSeasons = new Set(section.rows.map((r) => String(r.season ?? ""))).size;
                      const isRegular = section.phase === "09";
                      return (
                        <div
                          key={section.phase}
                          className="rounded-xl bg-[#0D152B] border border-[#1E2B4D] overflow-hidden shadow-sm"
                        >
                          <div className="px-4 py-3 bg-[#070B19]/80 border-b border-[#1E2B4D] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2">
                              {isRegular ? (
                                <BarChart3 className="w-4 h-4 text-[#FDB827] shrink-0" />
                              ) : (
                                <Trophy className="w-4 h-4 text-[#FDB827] shrink-0" />
                              )}
                              <div>
                                <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono">
                                  {isRegular ? "Estadísticas Generales por Temporada" : section.title}
                                </h3>
                                <p className="text-[11px] text-slate-400">
                                  {isRegular
                                    ? "Temporada Regular LVBP (Historial completo) • Métricas tradicionales y avanzadas"
                                    : `${section.title} LVBP • Desempeño histórico por temporada`}
                                </p>
                              </div>
                            </div>
                            <ColumnViewToggle
                              columnView={columnView}
                              onChange={setColumnView}
                              ariaLabel={`Vista de columnas ${section.title}`}
                            />
                          </div>

                          {totalRow && (
                            <div className="px-4 py-2 bg-[#0A1124] border-b border-[#1E2B4D]/80 text-[11px] font-mono text-slate-300">
                              <span className="text-[#FDB827] font-semibold">
                                {isRegular ? "De por vida" : section.title} LVBP ({distinctSeasons} temp.)
                              </span>
                              {" • "}
                              {totalRow.games} JJ • {totalRow.inningsDisplay} IP • {totalRow.strikeouts} SO •{" "}
                              {totalRow.era.toFixed(2)} ERA • {totalRow.whip.toFixed(2)} WHIP
                            </div>
                          )}

                          {isRegular && columnView !== "traditional" && <PlusStatsLegend isPitcher={true} />}

                          <PitchingSeasonTable
                            rows={adapted.map((a, idx) => ({
                              key: `${String(a.raw.season)}-${String(a.raw.team_code)}-${idx}`,
                              label: String(a.raw.season ?? "—"),
                              stats: a.stats,
                            }))}
                            totalRow={totalRow}
                            totalLabel={`Total ${section.title} LVBP (${distinctSeasons} temp.)`}
                            columnView={columnView}
                            firstColumnHeader="TEMPORADA"
                          />
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Tab Fildeo */}
              {activeTab === "fielding" && (
                <div className="space-y-6">
                  {detail.fielding.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4">Sin registros de fildeo disponibles.</p>
                  ) : (
                    groupRowsByPhase(detail.fielding).map((section) => (
                      <div key={section.phase} className="space-y-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#FDB827] border-b border-[#1E2B4D] pb-1.5">
                          {section.title}
                        </h3>
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs font-mono text-left">
                            <thead className="text-slate-400 border-b border-[#1E2B4D]">
                              <tr>
                                <th className="py-2 pr-3">Temp</th>
                                <th className="py-2 pr-3">Eq</th>
                                <th className="py-2 pr-3">Pos</th>
                                <th className="py-2 pr-2 text-right">JJ</th>
                                <th className="py-2 pr-2 text-right">INN</th>
                                <th className="py-2 pr-2 text-right">PO</th>
                                <th className="py-2 pr-2 text-right">A</th>
                                <th className="py-2 pr-2 text-right">E</th>
                                <th className="py-2 pr-2 text-right">DP</th>
                                <th className="py-2 text-right">%FIL</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#1E2B4D]/50 text-slate-200">
                              {section.rows.map((r, i) => (
                                <tr key={i} className="hover:bg-[#111C38]">
                                  <td className="py-1.5 pr-3 font-bold">{fmtVal(r.season)}</td>
                                  <td className="py-1.5 pr-3 text-[#FDB827]">{fmtVal(r.team_code)}</td>
                                  <td className="py-1.5 pr-3">{fmtVal(r.pos)}</td>
                                  <td className="py-1.5 pr-2 text-right">{fmtVal(r.g)}</td>
                                  <td className="py-1.5 pr-2 text-right">{fmtVal(r.inn_str)}</td>
                                  <td className="py-1.5 pr-2 text-right">{fmtVal(r.po)}</td>
                                  <td className="py-1.5 pr-2 text-right">{fmtVal(r.a)}</td>
                                  <td className="py-1.5 pr-2 text-right">{fmtVal(r.e)}</td>
                                  <td className="py-1.5 pr-2 text-right">{fmtVal(r.dp)}</td>
                                  <td className="py-1.5 text-right">{fmtVal(r.pct, 3)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab MLB */}
              {activeTab === "mlb" && (
                <div className="space-y-2 text-xs font-mono">
                  {detail.mlb.length === 0 ? (
                    <p className="text-slate-400 py-4">Sin registros en Grandes Ligas.</p>
                  ) : (
                    detail.mlb.map((r, i) => (
                      <div key={i} className="p-2.5 rounded bg-[#070B19] border border-[#1E2B4D] flex flex-wrap gap-x-4 gap-y-1">
                        <span className="text-[#FDB827] font-bold">{fmtVal(r.season)} • {fmtVal(r.team_code)} ({fmtVal(r.league)})</span>
                        <span className="text-slate-400 uppercase">{fmtVal(r.category)} {r.pos ? `(${r.pos})` : ""}</span>
                        <span className="text-slate-300 truncate">{JSON.stringify(r.stats)}</span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab Bitácora */}
              {activeTab === "gamelogs" && (
                <div className="space-y-2 text-xs font-mono">
                  {detail.gamelogs.length === 0 ? (
                    <p className="text-slate-400 py-4">
                      Aún sin bitácora detallada (se carga en la Etapa 2 o desde boxscores).
                    </p>
                  ) : (
                    detail.gamelogs.slice(0, 50).map((r, i) => (
                      <div key={i} className="p-2 rounded bg-[#070B19] border border-[#1E2B4D] flex flex-wrap justify-between gap-2">
                        <span>{fmtVal(r.game_date)} • {fmtVal(r.team_code)} vs {fmtVal(r.opponent)} ({fmtVal(r.result)})</span>
                        <span className="text-slate-400">{fmtVal(r.role)}</span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab Splits/VS */}
              {activeTab === "splits" && (
                <div className="space-y-2 text-xs font-mono">
                  {detail.splits.length === 0 && detail.vs.length === 0 ? (
                    <p className="text-slate-400 py-4">
                      Splits situacionales y duelos VS pendientes de la Etapa 2.
                    </p>
                  ) : (
                    <>
                      {detail.splits.slice(0, 30).map((r, i) => (
                        <div key={`s-${i}`} className="p-2 rounded bg-[#070B19] border border-[#1E2B4D]">
                          <span className="text-[#FDB827]">{fmtVal(r.season)} • {fmtVal(r.split_group)} → {fmtVal(r.split_key)}: </span>
                          <span className="text-slate-300">{JSON.stringify(r.stats)}</span>
                        </div>
                      ))}
                      {detail.vs.slice(0, 30).map((r, i) => (
                        <div key={`v-${i}`} className="p-2 rounded bg-[#070B19] border border-[#1E2B4D]">
                          <span className="text-emerald-400">{fmtVal(r.season)} • VS {fmtVal(r.opponent_key)}: </span>
                          <span className="text-slate-300">{JSON.stringify(r.stats)}</span>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {!loadingDetail && !detailError && !p && (
            <div className="py-12 text-center text-xs text-slate-400">
              Usa el buscador superior para seleccionar un pelotero y ver su trayectoria completa.
            </div>
          )}
        </div>
    </div>
  );
}
