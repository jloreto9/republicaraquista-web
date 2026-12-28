"use client";

import { useState } from "react";
import Image from "next/image";
import type {
  BatterPropMarket,
  BatterPropProjection,
  GameProjection,
  HitRate,
  StarterPropLine,
  StarterPropProjection,
} from "@/types/probabilidades";
import { MapPin, Calendar, Users, Shield, BarChart3, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

type CardTab = "resumen" | "juego" | "bateadores" | "abridores";

interface GameProbabilityCardProps {
  game: GameProjection;
  id?: string;
}

function formatHitRate(hr?: HitRate): string {
  if (!hr || hr.games <= 0) return "Sin histórico";
  return `${hr.hits}/${hr.games} (${Math.round(hr.pct * 100)}%)`;
}

function formatAvg(val: number): string {
  return val.toFixed(3).replace(/^0/, "");
}

function DualProbBar({
  leftLabel,
  leftPct,
  rightLabel,
  rightPct,
  leftColor = "bg-[#5A98D4]",
  rightColor = "bg-[#FDB827]",
}: {
  leftLabel: string;
  leftPct: number;
  rightLabel: string;
  rightPct: number;
  leftColor?: string;
  rightColor?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-semibold tabular-data">
        <span className="text-[#F4F7FC]">
          {leftLabel} <strong className="text-[#C7D2EE]">{leftPct.toFixed(1)}%</strong>
        </span>
        <span className="text-[#F4F7FC]">
          <strong className="text-[#C7D2EE]">{rightPct.toFixed(1)}%</strong> {rightLabel}
        </span>
      </div>
      <div className="h-2.5 w-full bg-[#070B19] rounded-full overflow-hidden flex border border-[#1D2B4E]">
        <div className={cn("h-full", leftColor)} style={{ width: `${leftPct}%` }} />
        <div className={cn("h-full", rightColor)} style={{ width: `${rightPct}%` }} />
      </div>
    </div>
  );
}

function StarterPropPanel({
  starter,
  kIdx,
  erIdx,
  outsIdx,
  onSelectK,
  onSelectEr,
  onSelectOuts,
}: {
  starter: StarterPropProjection;
  kIdx: number;
  erIdx: number;
  outsIdx: number;
  onSelectK: (idx: number) => void;
  onSelectEr: (idx: number) => void;
  onSelectOuts: (idx: number) => void;
}) {
  const renderSelector = (
    title: string,
    lines: StarterPropLine[],
    activeIdx: number,
    onSelect: (idx: number) => void,
    unit: string,
    expected: number
  ) => {
    const selected = lines[Math.min(activeIdx, Math.max(0, lines.length - 1))];
    if (!selected) return null;

    return (
      <div className="space-y-2 py-3 border-t border-[#1D2B4E]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#F4F7FC]">
            {title} <span className="text-[#9BAAD0] font-normal tabular-data">(Proy. {expected.toFixed(1)} {unit})</span>
          </span>
          <div className="flex flex-wrap gap-1">
            {lines.map((l, idx) => (
              <button
                key={`${title}-${l.line}`}
                type="button"
                onClick={() => onSelect(idx)}
                className={cn(
                  "px-2 py-0.5 rounded text-[11px] font-bold tabular-data transition-colors cursor-pointer border",
                  idx === activeIdx
                    ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                    : "bg-[#070B19] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC]"
                )}
              >
                {l.line}
              </button>
            ))}
          </div>
        </div>

        <DualProbBar
          leftLabel={`Más de ${selected.line}`}
          leftPct={selected.overProb * 100}
          rightLabel={`Menos de ${selected.line}`}
          rightPct={selected.underProb * 100}
          leftColor="bg-emerald-400"
          rightColor="bg-[#5A98D4]"
        />

        <div className="flex items-center justify-between text-[11px] text-[#9BAAD0] tabular-data">
          <span>Acierto Más de: {formatHitRate(selected.overHitRate)}</span>
          <span>Acierto Menos de: {formatHitRate(selected.underHitRate)}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="p-4 bg-[#070B19] border border-[#1D2B4E] rounded-md space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-[11px] font-semibold text-[#FDB827]">{starter.teamAbbr}</span>
          <h4 className="font-display text-lg font-bold text-[#F4F7FC] leading-tight">
            {starter.playerName}
          </h4>
        </div>
        {starter.hasSample ? (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#121D3A] text-[#C7D2EE] border border-[#1D2B4E] tabular-data">
            {starter.gamesStarted} sal. · {starter.inningsPitched.toFixed(1)} IP
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#121D3A] text-[#9BAAD0] border border-[#1D2B4E]">
            Muestra insuficiente
          </span>
        )}
      </div>

      {!starter.hasSample ? (
        <p className="text-xs text-[#9BAAD0] py-3 border-t border-[#1D2B4E] leading-relaxed">
          {starter.playerName === "Por confirmar"
            ? "Abridor aún no anunciado en la cartelera oficial."
            : "No hay suficientes salidas registradas en la temporada activa para proyectar líneas individuales de este abridor."}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#1D2B4E] text-center tabular-data">
            <div>
              <span className="block text-[11px] text-[#9BAAD0]">ERA</span>
              <span className="text-sm font-bold text-[#F4F7FC]">{starter.era?.toFixed(2) ?? "—"}</span>
            </div>
            <div>
              <span className="block text-[11px] text-[#9BAAD0]">FIP</span>
              <span className="text-sm font-bold text-[#F4F7FC]">{starter.fip?.toFixed(2) ?? "—"}</span>
            </div>
            <div>
              <span className="block text-[11px] text-[#9BAAD0]">K/9</span>
              <span className="text-sm font-bold text-[#F4F7FC]">{starter.k9?.toFixed(1) ?? "—"}</span>
            </div>
            <div>
              <span className="block text-[11px] text-[#9BAAD0]">Outs/Sal</span>
              <span className="text-sm font-bold text-[#F4F7FC]">{starter.avgOutsPerStart?.toFixed(1) ?? "—"}</span>
            </div>
          </div>

          {renderSelector(
            "Ponches",
            starter.strikeoutLines,
            kIdx,
            onSelectK,
            "K",
            starter.expectedStrikeouts
          )}
          {renderSelector(
            "Carreras limpias",
            starter.earnedRunLines,
            erIdx,
            onSelectEr,
            "CL",
            starter.expectedEarnedRuns
          )}
          {renderSelector(
            "Outs registrados",
            starter.outsLines,
            outsIdx,
            onSelectOuts,
            "outs",
            starter.expectedOuts
          )}
        </>
      )}
    </div>
  );
}

const BATTER_MARKET_OPTIONS: Array<{ key: string; market: BatterPropMarket; threshold: number; label: string }> = [
  { key: "hits-1", market: "hits", threshold: 1, label: "1+ Hit" },
  { key: "hits-2", market: "hits", threshold: 2, label: "2+ Hits" },
  { key: "tb-2", market: "total_bases", threshold: 2, label: "2+ Bases" },
  { key: "runs-1", market: "runs", threshold: 1, label: "1+ C" },
  { key: "rbi-1", market: "rbi", threshold: 1, label: "1+ CI" },
  { key: "hr-1", market: "hr", threshold: 1, label: "1+ HR" },
];

export function GameProbabilityCard({ game, id }: GameProbabilityCardProps) {
  const [activeTab, setActiveTab] = useState<CardTab>("resumen");
  const defaultTotalIdx = Math.max(
    0,
    game.model.props.totalLines.findIndex((l) => l.line === game.model.recommendedTotal)
  );

  const [totalIdx, setTotalIdx] = useState(defaultTotalIdx);
  const [homeTtIdx, setHomeTtIdx] = useState(2); // 4.5
  const [awayTtIdx, setAwayTtIdx] = useState(2); // 4.5
  const [f5TotIdx, setF5TotIdx] = useState(1); // 4.5

  const [batterSide, setBatterSide] = useState<"away" | "home">("away");
  const [selectedBatterMarketKey, setSelectedBatterMarketKey] = useState<string>("hits-1");

  const [awayKIdx, setAwayKIdx] = useState(1); // 3.5
  const [awayErIdx, setAwayErIdx] = useState(1); // 2.5
  const [awayOutsIdx, setAwayOutsIdx] = useState(0); // 12.5
  const [homeKIdx, setHomeKIdx] = useState(1);
  const [homeErIdx, setHomeErIdx] = useState(1);
  const [homeOutsIdx, setHomeOutsIdx] = useState(0);

  const homeWinPct = game.model.homeWinProb * 100;
  const awayWinPct = game.model.awayWinProb * 100;
  const selectedTotal = game.model.props.totalLines[totalIdx] || game.model.props.totalLines[0];
  const selectedHomeTt = game.model.props.homeTeamTotalLines[homeTtIdx] || game.model.props.homeTeamTotalLines[0];
  const selectedAwayTt = game.model.props.awayTeamTotalLines[awayTtIdx] || game.model.props.awayTeamTotalLines[0];
  const selectedF5Tot = game.model.props.f5.totalLines[f5TotIdx] || game.model.props.f5.totalLines[0];

  const activeBatters: BatterPropProjection[] =
    batterSide === "away" ? game.batterProps.away : game.batterProps.home;
  const activeLineupSource =
    batterSide === "away" ? game.awayLineupSource : game.homeLineupSource;
  const activeMarketMeta =
    BATTER_MARKET_OPTIONS.find((m) => m.key === selectedBatterMarketKey) || BATTER_MARKET_OPTIONS[0];

  const tabs: Array<{ id: CardTab; label: string; icon: typeof Layers }> = [
    { id: "resumen", label: "Resumen", icon: BarChart3 },
    { id: "juego", label: "Juego & Equipo", icon: Layers },
    { id: "bateadores", label: "Bateadores", icon: Users },
    { id: "abridores", label: "Abridores", icon: Shield },
  ];

  // Resumen rápido para tarjetas de señales clave
  const f5Leader =
    game.model.props.f5.homeWinProb >= game.model.props.f5.awayWinProb
      ? { abbr: game.homeTeamAbbr, pct: game.model.props.f5.homeWinProb * 100 }
      : { abbr: game.awayTeamAbbr, pct: game.model.props.f5.awayWinProb * 100 };

  const bestBatterQuick = [...game.batterProps.away, ...game.batterProps.home]
    .filter((b) => b.gamesPlayed >= 3)
    .map((b) => ({
      name: b.playerName,
      teamAbbr: b.teamAbbr,
      prob: b.props.find((p) => p.market === "hits" && p.threshold === 1)?.probability ?? 0,
    }))
    .sort((a, b) => b.prob - a.prob)[0];

  return (
    <article
      id={id}
      className="rounded-md bg-[#0D152B] border border-[#1D2B4E] hover:border-[#2A3D6B] transition-colors overflow-hidden scroll-mt-24"
    >
      {/* ── Barra Superior: Estadio, Parque y Hora ── */}
      <div className="px-4 py-2.5 bg-[#070B19] border-b border-[#1D2B4E] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-[#9BAAD0]">
          <MapPin className="w-3.5 h-3.5 text-[#FDB827] shrink-0" />
          <span className="font-semibold text-[#F4F7FC]">{game.stadium}</span>
          <span>({game.city})</span>
          <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[11px] tabular-data bg-[#121D3A] text-[#C7D2EE] border border-[#1D2B4E]">
            Factor parque: {game.parkFactor.runFactor.toFixed(2)}x
          </span>
        </div>

        <div className="flex items-center gap-2">
          {game.isOfficialCalendarGame && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/35">
              <Calendar className="w-3 h-3" />
              <span>{game.phaseLabel || "Juego Oficial LVBP"}</span>
            </span>
          )}
          {game.gameTime && (
            <span className="text-xs tabular-data font-bold text-[#9BAAD0]">
              {game.gameTime}
            </span>
          )}
        </div>
      </div>

      {game.seriesNote && (
        <div className="px-4 py-2 bg-[#121D3A]/60 border-b border-[#1D2B4E] text-xs text-[#C7D2EE]">
          {game.seriesNote}
        </div>
      )}

      {/* ── Duelo Principal ── */}
      <div className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Visitante */}
          <div className="md:col-span-5 flex items-center gap-3.5">
            <div className="relative w-12 h-12 rounded-md bg-[#070B19] border border-[#1D2B4E] p-1 flex items-center justify-center shrink-0">
              {game.awayTeamLogo ? (
                <Image
                  src={game.awayTeamLogo}
                  alt={game.awayTeamName}
                  width={40}
                  height={40}
                  className="object-contain"
                />
              ) : (
                <span className="font-bold text-xs text-[#F4F7FC]">{game.awayTeamAbbr}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-lg text-[#F4F7FC] truncate">
                  {game.awayTeamName}
                </span>
                <span className="text-xs font-semibold text-[#9BAAD0]">({game.awayTeamAbbr})</span>
              </div>
              <p className="mt-0.5 text-xs text-[#9BAAD0] truncate">
                {game.awayProbableStarter
                  ? `Abridor: ${game.awayProbableStarter}`
                  : "Abridor por confirmar"}
              </p>
            </div>
          </div>

          {/* Carreras Esperadas */}
          <div className="md:col-span-2 flex flex-col items-center justify-center py-2 md:py-0 border-y md:border-y-0 md:border-x border-[#1D2B4E]">
            <span className="text-[11px] font-semibold text-[#9BAAD0]">Carreras Proy.</span>
            <div className="font-display text-xl font-bold tabular-data text-[#F4F7FC] mt-0.5 flex items-center gap-2">
              <span className={cn(game.model.awayExpectedRuns > game.model.homeExpectedRuns && "text-[#FDB827]")}>
                {game.model.awayExpectedRuns.toFixed(1)}
              </span>
              <span className="text-[#7082AD] font-light">-</span>
              <span className={cn(game.model.homeExpectedRuns > game.model.awayExpectedRuns && "text-[#FDB827]")}>
                {game.model.homeExpectedRuns.toFixed(1)}
              </span>
            </div>
            <span className="text-[11px] tabular-data text-[#9BAAD0]">
              Total: {game.model.totalExpectedRuns.toFixed(1)}
            </span>
          </div>

          {/* Local */}
          <div className="md:col-span-5 flex items-center justify-start md:justify-end gap-3.5">
            <div className="flex-1 min-w-0 md:text-right">
              <div className="flex items-center md:justify-end gap-2">
                <span className="text-xs font-semibold text-[#9BAAD0]">({game.homeTeamAbbr})</span>
                <span className="font-display font-bold text-lg text-[#F4F7FC] truncate">
                  {game.homeTeamName}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#9BAAD0] truncate">
                {game.homeProbableStarter
                  ? `Abridor: ${game.homeProbableStarter}`
                  : "Abridor por confirmar"}
              </p>
            </div>
            <div className="relative w-12 h-12 rounded-md bg-[#070B19] border border-[#1D2B4E] p-1 flex items-center justify-center shrink-0">
              {game.homeTeamLogo ? (
                <Image
                  src={game.homeTeamLogo}
                  alt={game.homeTeamName}
                  width={40}
                  height={40}
                  className="object-contain"
                />
              ) : (
                <span className="font-bold text-xs text-[#F4F7FC]">{game.homeTeamAbbr}</span>
              )}
            </div>
          </div>
        </div>

        {/* ── Pestañas Internas ── */}
        <div
          role="tablist"
          aria-label={`Secciones de probabilidades para ${game.awayTeamAbbr} vs ${game.homeTeamAbbr}`}
          className="flex flex-wrap gap-1 border-b border-[#1D2B4E] pb-2"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer",
                  isActive
                    ? "bg-[#FDB827] text-[#070B19]"
                    : "bg-[#070B19] text-[#9BAAD0] hover:text-[#F4F7FC] border border-[#1D2B4E]"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── Tab 1: Resumen ── */}
        {activeTab === "resumen" && (
          <div className="space-y-4">
            <DualProbBar
              leftLabel={game.awayTeamAbbr}
              leftPct={awayWinPct}
              rightLabel={game.homeTeamAbbr}
              rightPct={homeWinPct}
            />

            <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#1D2B4E] rounded-md bg-[#070B19] divide-y lg:divide-y-0 lg:divide-x divide-[#1D2B4E]">
              <div className="p-3">
                <span className="block text-[11px] font-semibold text-[#9BAAD0]">
                  Líder primeras 5 (F5)
                </span>
                <span className="font-display text-lg font-bold text-[#F4F7FC] tabular-data">
                  {f5Leader.abbr} {f5Leader.pct.toFixed(1)}%
                </span>
                <span className="block text-[11px] text-[#9BAAD0] tabular-data">
                  Empate: {(game.model.props.f5.tieProb * 100).toFixed(1)}%
                </span>
              </div>

              <div className="p-3">
                <span className="block text-[11px] font-semibold text-[#9BAAD0]">
                  Sin carreras 1er inning
                </span>
                <span className="font-display text-lg font-bold text-[#F4F7FC] tabular-data">
                  {(game.model.props.firstInning.nrfiProb * 100).toFixed(1)}%
                </span>
                <span className="block text-[11px] text-[#9BAAD0] tabular-data">
                  Con carreras: {(game.model.props.firstInning.yrfiProb * 100).toFixed(1)}%
                </span>
              </div>

              <div className="p-3">
                <span className="block text-[11px] font-semibold text-[#9BAAD0]">
                  Total de carreras ({game.model.recommendedTotal})
                </span>
                <span className="font-display text-lg font-bold text-[#F4F7FC] tabular-data">
                  {game.model.overProb >= game.model.underProb ? "Más" : "Menos"}{" "}
                  {(Math.max(game.model.overProb, game.model.underProb) * 100).toFixed(1)}%
                </span>
                <span className="block text-[11px] text-[#9BAAD0] tabular-data">
                  Proy.: {game.model.totalExpectedRuns.toFixed(1)} carreras
                </span>
              </div>

              <div className="p-3">
                <span className="block text-[11px] font-semibold text-[#9BAAD0]">
                  Bateador destacado (1+ Hit)
                </span>
                {bestBatterQuick ? (
                  <>
                    <span className="block text-sm font-bold text-[#F4F7FC] truncate">
                      {bestBatterQuick.name}
                    </span>
                    <span className="block text-[11px] text-emerald-400 font-bold tabular-data">
                      {bestBatterQuick.teamAbbr} · {(bestBatterQuick.prob * 100).toFixed(1)}%
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-[#9BAAD0]">Sin lineup cargado</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Tab 2: Juego & Equipo ── */}
        {activeTab === "juego" && (
          <div className="space-y-4">
            {/* Total de Carreras Alterno */}
            <div className="p-4 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-[#F4F7FC]">
                    Total de carreras del partido
                  </h4>
                  <p className="text-[11px] text-[#9BAAD0] tabular-data">
                    Proyección del modelo: {game.model.totalExpectedRuns.toFixed(1)} carreras
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {game.model.props.totalLines.map((l, idx) => (
                    <button
                      key={`tot-${l.line}`}
                      type="button"
                      onClick={() => setTotalIdx(idx)}
                      className={cn(
                        "px-2.5 py-1 rounded text-[11px] font-bold tabular-data border transition-colors cursor-pointer",
                        idx === totalIdx
                          ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                          : "bg-[#0D152B] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC]"
                      )}
                    >
                      {l.line}
                    </button>
                  ))}
                </div>
              </div>

              {selectedTotal && (
                <>
                  <DualProbBar
                    leftLabel={`Más de ${selectedTotal.line}`}
                    leftPct={selectedTotal.overProb * 100}
                    rightLabel={`Menos de ${selectedTotal.line}`}
                    rightPct={selectedTotal.underProb * 100}
                    leftColor="bg-emerald-400"
                    rightColor="bg-[#5A98D4]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9BAAD0] tabular-data">
                    <span>Histórico local (Más): {formatHitRate(selectedTotal.overHitRate)}</span>
                    <span>Histórico local (Menos): {formatHitRate(selectedTotal.underHitRate)}</span>
                  </div>
                </>
              )}
            </div>

            {/* Totales por Equipo */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                {
                  abbr: game.awayTeamAbbr,
                  expected: game.model.awayExpectedRuns,
                  lines: game.model.props.awayTeamTotalLines,
                  idx: awayTtIdx,
                  setIdx: setAwayTtIdx,
                  selected: selectedAwayTt,
                },
                {
                  abbr: game.homeTeamAbbr,
                  expected: game.model.homeExpectedRuns,
                  lines: game.model.props.homeTeamTotalLines,
                  idx: homeTtIdx,
                  setIdx: setHomeTtIdx,
                  selected: selectedHomeTt,
                },
              ].map((teamTt) => (
                <div
                  key={`tt-${teamTt.abbr}`}
                  className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#F4F7FC]">
                      Total {teamTt.abbr}{" "}
                      <span className="font-normal text-[#9BAAD0] tabular-data">
                        ({teamTt.expected.toFixed(1)})
                      </span>
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {teamTt.lines.map((l, idx) => (
                        <button
                          key={`tt-${teamTt.abbr}-${l.line}`}
                          type="button"
                          onClick={() => teamTt.setIdx(idx)}
                          className={cn(
                            "px-2 py-0.5 rounded text-[11px] font-bold tabular-data border transition-colors cursor-pointer",
                            idx === teamTt.idx
                              ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                              : "bg-[#0D152B] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC]"
                          )}
                        >
                          {l.line}
                        </button>
                      ))}
                    </div>
                  </div>

                  {teamTt.selected && (
                    <>
                      <DualProbBar
                        leftLabel={`Más de ${teamTt.selected.line}`}
                        leftPct={teamTt.selected.overProb * 100}
                        rightLabel={`Menos de ${teamTt.selected.line}`}
                        rightPct={teamTt.selected.underProb * 100}
                        leftColor="bg-emerald-400"
                        rightColor="bg-[#5A98D4]"
                      />
                      <p className="text-[11px] text-[#9BAAD0] tabular-data">
                        Acierto Más de {teamTt.selected.line}: {formatHitRate(teamTt.selected.overHitRate)}
                      </p>
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Margen, F5 y 1er Inning */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {/* Margen ±1.5 */}
              <div className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-2 text-xs tabular-data">
                <h4 className="font-bold text-[#F4F7FC]">Margen de victoria (±1.5)</h4>
                <div className="flex justify-between text-[#9BAAD0]">
                  <span>{game.homeTeamAbbr} gana por 2+:</span>
                  <strong className="text-[#F4F7FC]">
                    {(game.model.props.runline.homeMinus15Prob * 100).toFixed(1)}%
                  </strong>
                </div>
                <div className="flex justify-between text-[#9BAAD0]">
                  <span>{game.awayTeamAbbr} gana o pierde por 1:</span>
                  <strong className="text-[#F4F7FC]">
                    {(game.model.props.runline.awayPlus15Prob * 100).toFixed(1)}%
                  </strong>
                </div>
                <div className="flex justify-between text-[#9BAAD0] pt-1.5 border-t border-[#1D2B4E]">
                  <span>{game.awayTeamAbbr} gana por 2+:</span>
                  <strong className="text-[#F4F7FC]">
                    {(game.model.props.runline.awayMinus15Prob * 100).toFixed(1)}%
                  </strong>
                </div>
                <div className="flex justify-between text-[#9BAAD0]">
                  <span>{game.homeTeamAbbr} gana o pierde por 1:</span>
                  <strong className="text-[#F4F7FC]">
                    {(game.model.props.runline.homePlus15Prob * 100).toFixed(1)}%
                  </strong>
                </div>
              </div>

              {/* F5 */}
              <div className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-[#F4F7FC]">Primeras 5 entradas (F5)</h4>
                  <span className="text-[11px] text-[#9BAAD0] tabular-data">
                    {game.model.props.f5.expectedAwayRuns.toFixed(1)}–{game.model.props.f5.expectedHomeRuns.toFixed(1)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center tabular-data">
                  <div className="p-1.5 rounded bg-[#0D152B] border border-[#1D2B4E]">
                    <span className="block text-[11px] text-[#9BAAD0]">{game.awayTeamAbbr}</span>
                    <strong className="text-[#F4F7FC]">{(game.model.props.f5.awayWinProb * 100).toFixed(1)}%</strong>
                  </div>
                  <div className="p-1.5 rounded bg-[#0D152B] border border-[#1D2B4E]">
                    <span className="block text-[11px] text-[#9BAAD0]">Empate</span>
                    <strong className="text-[#F4F7FC]">{(game.model.props.f5.tieProb * 100).toFixed(1)}%</strong>
                  </div>
                  <div className="p-1.5 rounded bg-[#0D152B] border border-[#1D2B4E]">
                    <span className="block text-[11px] text-[#9BAAD0]">{game.homeTeamAbbr}</span>
                    <strong className="text-[#F4F7FC]">{(game.model.props.f5.homeWinProb * 100).toFixed(1)}%</strong>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 pt-1">
                  <span className="text-[11px] text-[#9BAAD0]">Total F5:</span>
                  <div className="flex gap-1">
                    {game.model.props.f5.totalLines.map((l, idx) => (
                      <button
                        key={`f5-${l.line}`}
                        type="button"
                        onClick={() => setF5TotIdx(idx)}
                        className={cn(
                          "px-1.5 py-0.5 rounded text-[11px] font-bold tabular-data border cursor-pointer",
                          idx === f5TotIdx
                            ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                            : "bg-[#0D152B] text-[#9BAAD0] border-[#1D2B4E]"
                        )}
                      >
                        {l.line}
                      </button>
                    ))}
                  </div>
                </div>
                {selectedF5Tot && (
                  <p className="text-[11px] text-[#C7D2EE] tabular-data">
                    Más {selectedF5Tot.line}: <strong>{(selectedF5Tot.overProb * 100).toFixed(1)}%</strong> · Menos {selectedF5Tot.line}: <strong>{(selectedF5Tot.underProb * 100).toFixed(1)}%</strong>
                  </p>
                )}
              </div>

              {/* 1er Inning NRFI / YRFI */}
              <div className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-2.5 text-xs">
                <h4 className="font-bold text-[#F4F7FC]">1er Inning (NRFI / YRFI)</h4>
                <DualProbBar
                  leftLabel="Sin carreras"
                  leftPct={game.model.props.firstInning.nrfiProb * 100}
                  rightLabel="Con carreras"
                  rightPct={game.model.props.firstInning.yrfiProb * 100}
                  leftColor="bg-emerald-400"
                  rightColor="bg-[#FDB827]"
                />
                <p className="text-[11px] text-[#9BAAD0] leading-relaxed tabular-data">
                  Carreras esperadas en 1er inning: <strong className="text-[#F4F7FC]">{game.model.props.firstInning.expectedFirstInningRuns.toFixed(2)}</strong>. Calculado por distribución de carreras del partido.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Tab 3: Bateadores ── */}
        {activeTab === "bateadores" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setBatterSide("away")}
                  className={cn(
                    "px-3 py-1 rounded-md text-xs font-bold border transition-colors cursor-pointer",
                    batterSide === "away"
                      ? "bg-[#121D3A] text-[#FDB827] border-[#FDB827]/50"
                      : "bg-[#070B19] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC]"
                  )}
                >
                  {game.awayTeamAbbr} ({game.batterProps.away.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBatterSide("home")}
                  className={cn(
                    "px-3 py-1 rounded-md text-xs font-bold border transition-colors cursor-pointer",
                    batterSide === "home"
                      ? "bg-[#121D3A] text-[#FDB827] border-[#FDB827]/50"
                      : "bg-[#070B19] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC]"
                  )}
                >
                  {game.homeTeamAbbr} ({game.batterProps.home.length})
                </button>

                <span className="ml-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-[#070B19] text-[#9BAAD0] border border-[#1D2B4E]">
                  {activeLineupSource === "confirmed"
                    ? "Lineup confirmado"
                    : activeLineupSource === "recent"
                    ? "Lineup reciente"
                    : "Sin lineup"}
                </span>
              </div>

              <div className="flex flex-wrap gap-1">
                {BATTER_MARKET_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedBatterMarketKey(opt.key)}
                    className={cn(
                      "px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer transition-colors",
                      selectedBatterMarketKey === opt.key
                        ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                        : "bg-[#070B19] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC]"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {activeBatters.length === 0 ? (
              <div className="p-5 rounded-md bg-[#070B19] border border-[#1D2B4E] text-center text-xs text-[#9BAAD0]">
                No hay suficientes registros de bateo en la temporada activa para mostrar proyecciones de este equipo.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-md border border-[#1D2B4E] bg-[#070B19]">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#0D152B] text-[#9BAAD0] border-b border-[#1D2B4E]">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">#</th>
                      <th className="py-2.5 px-3 font-semibold">Bateador</th>
                      <th className="py-2.5 px-2 font-semibold text-right hidden sm:table-cell">AVG/OBP/SLG</th>
                      <th className="py-2.5 px-2 font-semibold text-right">{activeMarketMeta.label}</th>
                      <th className="py-2.5 px-2 font-semibold text-right">Acierto temp.</th>
                      <th className="py-2.5 px-2 font-semibold text-right hidden md:table-cell">1+ Hit</th>
                      <th className="py-2.5 px-2 font-semibold text-right hidden md:table-cell">2+ Bases</th>
                      <th className="py-2.5 px-2 font-semibold text-right hidden lg:table-cell">1+ HR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1D2B4E] tabular-data">
                    {activeBatters.map((b) => {
                      const mainProp = b.props.find(
                        (p) => p.market === activeMarketMeta.market && p.threshold === activeMarketMeta.threshold
                      );
                      const p1Hit = b.props.find((p) => p.market === "hits" && p.threshold === 1);
                      const p2Tb = b.props.find((p) => p.market === "total_bases" && p.threshold === 2);
                      const pHr = b.props.find((p) => p.market === "hr" && p.threshold === 1);

                      return (
                        <tr key={b.playerId} className="hover:bg-[#0D152B] transition-colors">
                          <td className="py-2.5 px-3 text-[#7082AD] font-semibold">
                            {b.battingOrder ?? "—"}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-[#F4F7FC] block">{b.playerName}</span>
                            <span className="text-[11px] text-[#9BAAD0]">
                              {b.gamesPlayed} J · {b.plateAppearances} PA · Esp. {b.expectedPa.toFixed(1)} PA
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right text-[#C7D2EE] hidden sm:table-cell">
                            {formatAvg(b.avg)}/{formatAvg(b.obp)}/{formatAvg(b.slg)}
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            <span
                              className={cn(
                                "font-bold text-sm",
                                (mainProp?.probability ?? 0) >= 0.65
                                  ? "text-emerald-400"
                                  : (mainProp?.probability ?? 0) >= 0.4
                                  ? "text-[#FDB827]"
                                  : "text-[#F4F7FC]"
                              )}
                            >
                              {mainProp ? `${(mainProp.probability * 100).toFixed(1)}%` : "—"}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right text-[#C7D2EE]">
                            {mainProp ? formatHitRate(mainProp.hitRate) : "—"}
                          </td>
                          <td className="py-2.5 px-2 text-right text-[#9BAAD0] hidden md:table-cell">
                            {p1Hit ? `${(p1Hit.probability * 100).toFixed(0)}%` : "—"}
                          </td>
                          <td className="py-2.5 px-2 text-right text-[#9BAAD0] hidden md:table-cell">
                            {p2Tb ? `${(p2Tb.probability * 100).toFixed(0)}%` : "—"}
                          </td>
                          <td className="py-2.5 px-2 text-right text-[#9BAAD0] hidden lg:table-cell">
                            {pHr ? `${(pHr.probability * 100).toFixed(1)}%` : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── Tab 4: Abridores ── */}
        {activeTab === "abridores" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <StarterPropPanel
              starter={game.starterProps.away}
              kIdx={awayKIdx}
              erIdx={awayErIdx}
              outsIdx={awayOutsIdx}
              onSelectK={setAwayKIdx}
              onSelectEr={setAwayErIdx}
              onSelectOuts={setAwayOutsIdx}
            />
            <StarterPropPanel
              starter={game.starterProps.home}
              kIdx={homeKIdx}
              erIdx={homeErIdx}
              outsIdx={homeOutsIdx}
              onSelectK={setHomeKIdx}
              onSelectEr={setHomeErIdx}
              onSelectOuts={setHomeOutsIdx}
            />
          </div>
        )}
      </div>
    </article>
  );
}
