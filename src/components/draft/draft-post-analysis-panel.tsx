"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Crosshair,
  Info,
  Shield,
  Target,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import {
  DRAFT_2026_CONSTANTS,
  DRAFT_RANKING_2026,
  LEONES_BULLPEN_PROJECTED,
  LEONES_COLLECTIVE_TABLE,
  LEONES_GAPS_2026,
  LEONES_INFIELD_NOTES,
  LEONES_PICKS_2026,
  LEONES_PICK_DETAILS,
  LEONES_PITCHING_BALANCE,
  LEONES_REVERSAL_NOTE,
  LEONES_ROTATION_PROJECTED,
  LEONES_VS_RIVALS_2026,
  MENDOZA_VS_INFIELD_ROWS,
  RIVALS_ANALYSIS_2026,
  ROUND_ROBIN_OUTLOOK,
  TERAN_VS_VALDEZ_ROWS,
  type DraftRivalId,
} from "@/data/lvbp-draft-2026-analysis";
import { getTeam } from "@/lib/constants";

type LeonesSubView = "picks" | "reconfig" | "matchups";

function gradeBadgeClass(grade: string): string {
  if (grade.startsWith("A")) {
    return "bg-[#34D399]/15 text-[#34D399] border-[#34D399]/35";
  }
  if (grade === "B+") {
    return "bg-[#FDB827]/15 text-[#FDB827] border-[#FDB827]/35";
  }
  return "bg-[#F87171]/15 text-[#F87171] border-[#F87171]/35";
}

function deltaToneClass(highlight?: "positive" | "negative" | "neutral"): string {
  if (highlight === "positive") return "text-[#34D399]";
  if (highlight === "negative") return "text-[#F87171]";
  return "text-[#9BAAD0]";
}

function TeamBadge({ teamId, abbr, size = "sm" }: { teamId: number; abbr: string; size?: "sm" | "md" }) {
  const team = getTeam(teamId);
  const dim = size === "md" ? "w-7 h-7" : "w-5 h-5";
  if (team?.logoUrl) {
    return (
      <img
        src={team.logoUrl}
        alt={abbr}
        className={`${dim} object-contain shrink-0`}
      />
    );
  }
  return (
    <span
      className={`${dim} rounded-md bg-[#121D3A] border border-[#2A3D6B] text-[11px] font-semibold text-[#F4F7FC] flex items-center justify-center shrink-0`}
    >
      {abbr}
    </span>
  );
}

export function DraftPostAnalysisPanel() {
  const [leonesSubView, setLeonesSubView] = useState<LeonesSubView>("picks");
  const [selectedRivalMatchup, setSelectedRivalMatchup] = useState<DraftRivalId>("cardenales");
  const [selectedRivalProfile, setSelectedRivalProfile] = useState<DraftRivalId>("cardenales");

  const activeMatchup =
    LEONES_VS_RIVALS_2026.find((r) => r.rivalId === selectedRivalMatchup) ??
    LEONES_VS_RIVALS_2026[0];

  const activeRival =
    RIVALS_ANALYSIS_2026.find((r) => r.id === selectedRivalProfile) ??
    RIVALS_ANALYSIS_2026[0];

  const leonesSubTabs: ReadonlyArray<{ id: LeonesSubView; label: string }> = [
    { id: "picks", label: "Picks y balance neto" },
    { id: "reconfig", label: "Rotación, bullpen e infield" },
    { id: "matchups", label: "Plan ante cada rival" },
  ];

  return (
    <div className="space-y-6">
      {/* A. Ranking del Draft y Panorama de los 5 Clasificados */}
      <section className="rounded-lg bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#1D2B4E] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#F4F7FC]">
                Ranking del Draft y panorama de los 5 clasificados
              </h2>
              <p className="text-xs text-[#9BAAD0]">
                Draft de Adiciones y Sustituciones LVBP 2026-2027 · Evaluación por impacto neto sobre las brechas reales de ronda regular.
              </p>
            </div>
          </div>
          <span className="text-xs text-[#7082AD] tabular-nums font-mono shrink-0">
            18/18 escogidos verificados
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#1D2B4E] bg-[#121D3A]/60 text-left text-xs text-[#9BAAD0]">
                <th className="py-2.5 px-4 font-semibold"># / Equipo</th>
                <th className="py-2.5 px-2.5 font-semibold text-center">Nota</th>
                <th className="py-2.5 px-2.5 font-semibold text-center">Récord</th>
                <th className="py-2.5 px-2.5 font-semibold text-right">Dif.</th>
                <th className="py-2.5 px-2.5 font-semibold text-right">OPS (OPS+)</th>
                <th className="py-2.5 px-2.5 font-semibold text-right">ERA (ERA-)</th>
                <th className="py-2.5 px-2.5 font-semibold text-right">FIP</th>
                <th className="py-2.5 px-2.5 font-semibold text-center">SV / BS</th>
                <th className="py-2.5 px-4 font-semibold min-w-[260px]">Picks (R1–R4) y veredicto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D2B4E]">
              {DRAFT_RANKING_2026.map((row) => (
                <tr
                  key={row.teamId}
                  className={
                    row.isLeones
                      ? "bg-[#FDB827]/[0.06] border-l-2 border-l-[#FDB827]"
                      : "hover:bg-[#121D3A]/35 transition-colors"
                  }
                >
                  <td className="py-3 px-4 whitespace-nowrap align-top">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`text-xs font-semibold tabular-nums font-mono w-4 ${
                          row.isLeones ? "text-[#FDB827]" : "text-[#7082AD]"
                        }`}
                      >
                        {row.rank}.°
                      </span>
                      <TeamBadge teamId={row.teamId} abbr={row.abbr} size="md" />
                      <div>
                        <div className="font-semibold text-[#F4F7FC] leading-tight">
                          {row.teamName}
                        </div>
                        <div className="text-[11px] text-[#9BAAD0] mt-0.5">
                          CA/CP {row.caCp}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2.5 text-center align-top whitespace-nowrap">
                    <span
                      className={`inline-block min-w-[2.25rem] px-2 py-0.5 rounded-md border text-xs font-bold tabular-nums font-mono ${gradeBadgeClass(row.grade)}`}
                    >
                      {row.grade}
                    </span>
                  </td>
                  <td className="py-3 px-2.5 text-center align-top tabular-nums font-mono text-xs text-[#F4F7FC] whitespace-nowrap">
                    {row.record}
                  </td>
                  <td
                    className={`py-3 px-2.5 text-right align-top tabular-nums font-mono text-xs font-semibold whitespace-nowrap ${
                      row.runDiff.startsWith("-") ? "text-[#F87171]" : "text-[#34D399]"
                    }`}
                  >
                    {row.runDiff}
                  </td>
                  <td className="py-3 px-2.5 text-right align-top tabular-nums font-mono text-xs text-[#F4F7FC] whitespace-nowrap">
                    {row.ops} <span className="text-[#7082AD]">({row.opsPlus})</span>
                  </td>
                  <td className="py-3 px-2.5 text-right align-top tabular-nums font-mono text-xs text-[#F4F7FC] whitespace-nowrap">
                    {row.era} <span className="text-[#7082AD]">({row.eraMinus})</span>
                  </td>
                  <td className="py-3 px-2.5 text-right align-top tabular-nums font-mono text-xs text-[#9BAAD0] whitespace-nowrap">
                    {row.fip}
                  </td>
                  <td className="py-3 px-2.5 text-center align-top tabular-nums font-mono text-xs text-[#F4F7FC] whitespace-nowrap">
                    {row.svBs}
                  </td>
                  <td className="py-3 px-4 align-top text-xs leading-relaxed">
                    <p className="font-semibold text-[#F4F7FC]">{row.picksSummary}</p>
                    <p className="text-[#9BAAD0] mt-1 max-w-prose">{row.verdict}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Proyección del Round Robin */}
        <div className="border-t border-[#1D2B4E] bg-[#121D3A]/35 px-4 py-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-0 md:divide-x md:divide-[#1D2B4E]">
          {ROUND_ROBIN_OUTLOOK.map((item, idx) => (
            <div
              key={item.title}
              className={idx === 0 ? "md:pr-4" : idx === 1 ? "md:px-4" : "md:pl-4"}
            >
              <h3 className="text-xs font-semibold text-[#FDB827]">{item.title}</h3>
              <p className="text-xs text-[#9BAAD0] mt-1 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* B. Análisis 360° de Leones del Caracas */}
      <section className="rounded-lg bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#1D2B4E] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <TeamBadge teamId={695} abbr="CAR" size="md" />
            <div>
              <h2 className="text-base font-semibold text-[#F4F7FC]">
                Análisis 360° — Leones del Caracas
              </h2>
              <p className="text-xs text-[#9BAAD0]">
                31-25 (.554, 2.º lugar, racha L6) · Mejor diferencial de la liga (+60) · Calificación del Draft: A (2.º puesto).
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Subsecciones de Leones del Caracas"
            className="flex flex-wrap items-center gap-1.5"
          >
            {leonesSubTabs.map((tab) => {
              const active = leonesSubView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLeonesSubView(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                      : "bg-[#121D3A] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC] hover:border-[#2A3D6B]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Brechas resueltas (resumen fijo compacto) */}
        <div className="border-b border-[#1D2B4E] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#1D2B4E] bg-[#070B19]/30">
          {LEONES_GAPS_2026.map((gap) => (
            <div key={gap.number} className="p-4 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold tabular-nums font-mono text-[#FDB827]">
                  {gap.number}
                </span>
                <h3 className="text-sm font-semibold text-[#F4F7FC]">{gap.title}</h3>
              </div>
              <p className="text-xs text-[#9BAAD0] leading-relaxed">{gap.summary}</p>
            </div>
          ))}
        </div>

        {leonesSubView === "picks" && (
          <div className="divide-y divide-[#1D2B4E]">
            {/* Balance agregado de pitcheo */}
            <div className="p-4 bg-[#121D3A]/30">
              <div className="flex items-center gap-2 mb-3">
                <ArrowRightLeft className="w-4 h-4 text-[#34D399] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#F4F7FC]">
                  Balance agregado del pitcheo adquirido vs. brazos cortados
                </h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-0 lg:divide-x lg:divide-[#1D2B4E]">
                <div className="lg:pr-5 space-y-1">
                  <div className="text-xs font-semibold text-[#34D399]">
                    {LEONES_PITCHING_BALANCE.incomingLabel}
                  </div>
                  <div className="text-xl font-bold tabular-nums font-mono text-[#F4F7FC]">
                    {LEONES_PITCHING_BALANCE.incomingIp} · {LEONES_PITCHING_BALANCE.incomingEra} ERA · {LEONES_PITCHING_BALANCE.incomingFip} FIP
                  </div>
                  <div className="text-xs text-[#9BAAD0] tabular-nums font-mono">
                    {LEONES_PITCHING_BALANCE.incomingEraMinus} ERA- · {LEONES_PITCHING_BALANCE.incomingWhip} WHIP · {LEONES_PITCHING_BALANCE.incomingKPct} K% · {LEONES_PITCHING_BALANCE.incomingBbPct} BB% · {LEONES_PITCHING_BALANCE.incomingKBbPct} K-BB% · {LEONES_PITCHING_BALANCE.incomingHr}
                  </div>
                </div>

                <div className="lg:px-5 space-y-1 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#1D2B4E]">
                  <div className="text-xs font-semibold text-[#F87171]">
                    {LEONES_PITCHING_BALANCE.outgoingLabel}
                  </div>
                  <div className="text-xl font-bold tabular-nums font-mono text-[#F4F7FC]">
                    {LEONES_PITCHING_BALANCE.outgoingIp} · {LEONES_PITCHING_BALANCE.outgoingEra} ERA · {LEONES_PITCHING_BALANCE.outgoingFip} FIP
                  </div>
                  <div className="text-xs text-[#9BAAD0] tabular-nums font-mono">
                    {LEONES_PITCHING_BALANCE.outgoingWhip} WHIP · {LEONES_PITCHING_BALANCE.outgoingKPct} K% · {LEONES_PITCHING_BALANCE.outgoingBbPct} BB% · {LEONES_PITCHING_BALANCE.outgoingKBbPct} K-BB% (sin Obando: 0.0 IP)
                  </div>
                </div>

                <div className="lg:pl-5 space-y-1 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#1D2B4E]">
                  <div className="text-xs font-semibold text-[#FDB827]">
                    Delta neto directo de pitcheo
                  </div>
                  <div className="text-xl font-bold tabular-nums font-mono text-[#34D399]">
                    {LEONES_PITCHING_BALANCE.deltaEra} · {LEONES_PITCHING_BALANCE.deltaFip}
                  </div>
                  <div className="text-xs text-[#9BAAD0] tabular-nums font-mono">
                    {LEONES_PITCHING_BALANCE.deltaWhip} · {LEONES_PITCHING_BALANCE.deltaIp} · ({LEONES_PITCHING_BALANCE.vsTeamEra} / {LEONES_PITCHING_BALANCE.vsTeamFip})
                  </div>
                </div>
              </div>
            </div>

            {/* Tabla 4 picks + delta neto */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#1D2B4E] bg-[#121D3A]/60 text-left text-xs text-[#9BAAD0]">
                    <th className="py-2.5 px-4 font-semibold">Ronda</th>
                    <th className="py-2.5 px-3 font-semibold">Llega (Origen)</th>
                    <th className="py-2.5 px-3 font-semibold">Línea 2026-2027</th>
                    <th className="py-2.5 px-3 font-semibold">Métricas clave</th>
                    <th className="py-2.5 px-3 font-semibold">Sale (Sustituido)</th>
                    <th className="py-2.5 px-4 font-semibold">Delta neto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D2B4E]">
                  {LEONES_PICKS_2026.map((pick) => (
                    <tr key={pick.round} className="hover:bg-[#121D3A]/35 transition-colors">
                      <td className="py-2.5 px-4 align-top whitespace-nowrap">
                        <span className="font-bold tabular-nums font-mono text-[#FDB827] text-xs">
                          {pick.round}
                        </span>
                        <div className="text-[11px] text-[#7082AD]">{pick.type}</div>
                      </td>
                      <td className="py-2.5 px-3 align-top whitespace-nowrap">
                        <div className="font-semibold text-[#F4F7FC]">{pick.incoming}</div>
                        <div className="text-xs text-[#9BAAD0]">
                          {pick.posHand} · {pick.origin}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 align-top text-xs tabular-nums font-mono text-[#F4F7FC]">
                        {pick.stats}
                      </td>
                      <td className="py-2.5 px-3 align-top text-xs tabular-nums font-mono text-[#9BAAD0]">
                        {pick.keyMetrics}
                      </td>
                      <td className="py-2.5 px-3 align-top text-xs text-[#9BAAD0]">
                        {pick.outgoing}
                      </td>
                      <td className="py-2.5 px-4 align-top text-xs font-semibold text-[#34D399]">
                        {pick.deltaNet}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Perfiles detallados */}
            <div className="divide-y divide-[#1D2B4E]">
              {LEONES_PICK_DETAILS.map((item) => (
                <div key={item.round} className="px-4 py-3.5 space-y-1.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-xs font-bold tabular-nums font-mono text-[#FDB827]">
                        {item.round}
                      </span>
                      <h3 className="text-sm font-semibold text-[#F4F7FC]">{item.player}</h3>
                    </div>
                    <span className="text-xs text-[#7082AD]">{item.meta}</span>
                  </div>
                  <p className="text-xs tabular-nums font-mono text-[#F4F7FC]/90">
                    {item.statsLine}
                  </p>
                  <p className="text-xs text-[#9BAAD0] leading-relaxed max-w-prose">
                    <strong className="text-[#F4F7FC]">Rol:</strong> {item.roleRead}
                  </p>
                  <p className="text-xs text-[#9BAAD0] leading-relaxed max-w-prose">
                    <strong className="text-[#F4F7FC]">Divisiones:</strong> {item.splits}
                  </p>
                </div>
              ))}
            </div>

            {/* Comparativas directas: Terán vs Valdez + Mendoza vs Infield */}
            <div className="grid grid-cols-1 xl:grid-cols-2 divide-y xl:divide-y-0 xl:divide-x divide-[#1D2B4E]">
              <div className="overflow-x-auto">
                <div className="px-4 py-2.5 border-b border-[#1D2B4E] bg-[#121D3A]/40">
                  <h3 className="text-xs font-semibold text-[#F4F7FC]">
                    R3 frente a frente: Saúl Terán vs. Kevin Valdez
                  </h3>
                </div>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#1D2B4E] text-left text-[#9BAAD0]">
                      <th className="py-2 px-4 font-semibold">Métrica</th>
                      <th className="py-2 px-2.5 font-semibold text-right">Terán</th>
                      <th className="py-2 px-2.5 font-semibold text-right">Valdez</th>
                      <th className="py-2 px-4 font-semibold text-right">Delta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1D2B4E]">
                    {TERAN_VS_VALDEZ_ROWS.map((row) => (
                      <tr key={row.metric}>
                        <td className="py-2 px-4 text-[#F4F7FC] font-medium">{row.metric}</td>
                        <td className="py-2 px-2.5 text-right tabular-nums font-mono text-[#F4F7FC]">
                          {row.teran}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums font-mono text-[#9BAAD0]">
                          {row.valdez}
                        </td>
                        <td
                          className={`py-2 px-4 text-right tabular-nums font-mono font-semibold ${deltaToneClass(row.highlight)}`}
                        >
                          {row.delta}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="overflow-x-auto">
                <div className="px-4 py-2.5 border-b border-[#1D2B4E] bg-[#121D3A]/40">
                  <h3 className="text-xs font-semibold text-[#F4F7FC]">
                    R4 impacto en la intermedia: Carlos Mendoza vs. cuadro interior
                  </h3>
                </div>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#1D2B4E] text-left text-[#9BAAD0]">
                      <th className="py-2 px-4 font-semibold">Jugador</th>
                      <th className="py-2 px-2 font-semibold text-right">PA</th>
                      <th className="py-2 px-2 font-semibold text-right">OBP</th>
                      <th className="py-2 px-2 font-semibold text-right">OPS</th>
                      <th className="py-2 px-2 font-semibold text-right">OPS+</th>
                      <th className="py-2 px-2 font-semibold text-right">K%</th>
                      <th className="py-2 px-4 font-semibold text-right">ΔOPS Mendoza</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1D2B4E]">
                    {MENDOZA_VS_INFIELD_ROWS.map((row) => (
                      <tr
                        key={row.player}
                        className={row.isBase ? "bg-[#FDB827]/[0.06]" : undefined}
                      >
                        <td className="py-2 px-4 text-[#F4F7FC] font-medium whitespace-nowrap">
                          {row.player} <span className="text-[#7082AD]">({row.pos})</span>
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums font-mono text-[#9BAAD0]">
                          {row.pa}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums font-mono text-[#F4F7FC]">
                          {row.obp}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums font-mono text-[#F4F7FC] font-semibold">
                          {row.ops}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums font-mono text-[#9BAAD0]">
                          {row.opsPlus}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums font-mono text-[#9BAAD0]">
                          {row.kPct}
                        </td>
                        <td
                          className={`py-2 px-4 text-right tabular-nums font-mono font-semibold ${
                            row.isBase
                              ? "text-[#FDB827]"
                              : row.deltaOps.startsWith("+")
                                ? "text-[#34D399]"
                                : "text-[#9BAAD0]"
                          }`}
                        >
                          {row.deltaOps}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tabla colectiva comparativa 5 equipos + liga */}
            <div className="overflow-x-auto">
              <div className="px-4 py-2.5 border-b border-[#1D2B4E] bg-[#121D3A]/40">
                <h3 className="text-xs font-semibold text-[#F4F7FC]">
                  Contexto colectivo de ronda regular 2026-2027 (5 clasificados y promedio de liga)
                </h3>
              </div>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#1D2B4E] text-left text-[#9BAAD0]">
                    <th className="py-2 px-4 font-semibold">Equipo</th>
                    <th className="py-2 px-2 font-semibold text-center">Récord</th>
                    <th className="py-2 px-2 font-semibold text-right">Dif.</th>
                    <th className="py-2 px-2 font-semibold text-right">AVG</th>
                    <th className="py-2 px-2 font-semibold text-right">OBP</th>
                    <th className="py-2 px-2 font-semibold text-right">SLG</th>
                    <th className="py-2 px-2 font-semibold text-right">OPS</th>
                    <th className="py-2 px-2 font-semibold text-right">R</th>
                    <th className="py-2 px-2 font-semibold text-right">HR</th>
                    <th className="py-2 px-2 font-semibold text-right">ERA</th>
                    <th className="py-2 px-2 font-semibold text-right">WHIP</th>
                    <th className="py-2 px-2 font-semibold text-right">FIP</th>
                    <th className="py-2 px-2 font-semibold text-right">K-BB%</th>
                    <th className="py-2 px-4 font-semibold text-center">SV/BS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D2B4E]">
                  {LEONES_COLLECTIVE_TABLE.map((row) => (
                    <tr
                      key={row.team}
                      className={
                        row.isLeones
                          ? "bg-[#FDB827]/[0.06] font-semibold"
                          : row.isLeague
                            ? "bg-[#121D3A]/45 italic text-[#9BAAD0]"
                            : undefined
                      }
                    >
                      <td className="py-2 px-4 text-[#F4F7FC] whitespace-nowrap">{row.team}</td>
                      <td className="py-2 px-2 text-center tabular-nums font-mono whitespace-nowrap text-[#F4F7FC]">
                        {row.record}
                      </td>
                      <td
                        className={`py-2 px-2 text-right tabular-nums font-mono ${
                          row.diff.startsWith("-")
                            ? "text-[#F87171]"
                            : row.diff.startsWith("+")
                              ? "text-[#34D399]"
                              : "text-[#7082AD]"
                        }`}
                      >
                        {row.diff}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums font-mono text-[#F4F7FC]">{row.avg}</td>
                      <td className="py-2 px-2 text-right tabular-nums font-mono text-[#F4F7FC]">{row.obp}</td>
                      <td className="py-2 px-2 text-right tabular-nums font-mono text-[#F4F7FC]">{row.slg}</td>
                      <td className="py-2 px-2 text-right tabular-nums font-mono text-[#F4F7FC]">{row.ops}</td>
                      <td className="py-2 px-2 text-right tabular-nums font-mono text-[#F4F7FC]">{row.r}</td>
                      <td className="py-2 px-2 text-right tabular-nums font-mono text-[#F4F7FC]">{row.hr}</td>
                      <td className="py-2 px-2 text-right tabular-nums font-mono text-[#F4F7FC]">{row.era}</td>
                      <td className="py-2 px-2 text-right tabular-nums font-mono text-[#F4F7FC]">{row.whip}</td>
                      <td className="py-2 px-2 text-right tabular-nums font-mono text-[#F4F7FC]">{row.fip}</td>
                      <td className="py-2 px-2 text-right tabular-nums font-mono text-[#9BAAD0]">{row.kBbPct}</td>
                      <td className="py-2 px-4 text-center tabular-nums font-mono whitespace-nowrap text-[#F4F7FC]">
                        {row.svBs}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {leonesSubView === "reconfig" && (
          <div className="divide-y divide-[#1D2B4E]">
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#1D2B4E]">
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#F4F7FC]">
                    Rotación abridora proyectada
                  </h3>
                </div>
                <p className="text-xs text-[#9BAAD0] leading-relaxed">
                  El Draft no trajo un abridor puro de 6 entradas. Birlingmair (0 GS en 32 G) rinde al máximo apagando incendios en el 5.º–6.º inning, mientras Tinoco aporta flexibilidad híbrida (relevo de alta exigencia o apertura corta).
                </p>
                <div className="divide-y divide-[#1D2B4E] border-t border-[#1D2B4E]">
                  {LEONES_ROTATION_PROJECTED.map((role) => (
                    <div key={role.slot} className="py-2.5 flex items-start gap-3">
                      <span className="text-xs font-bold tabular-nums font-mono text-[#FDB827] w-6 shrink-0 pt-0.5">
                        {role.slot}
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-[#F4F7FC]">{role.players}</div>
                        <p className="text-xs text-[#9BAAD0] mt-0.5 leading-relaxed">{role.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#34D399] shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#F4F7FC]">
                    Nuevo puente del bullpen (6.º al 9.º inning)
                  </h3>
                </div>
                <p className="text-xs text-[#9BAAD0] leading-relaxed">
                  La llegada de Birlingmair, Tinoco y Terán saca de las entradas de máxima presión a Alzolay (6.65 ERA), Steven Pérez (7.48 FIP), Curvelo (6.92 ERA), Arias (8.18 ERA) y Anraku (8.10 ERA).
                </p>
                <div className="divide-y divide-[#1D2B4E] border-t border-[#1D2B4E]">
                  {LEONES_BULLPEN_PROJECTED.map((role) => (
                    <div key={role.slot} className="py-2.5 space-y-0.5">
                      <div className="text-xs font-semibold text-[#34D399]">{role.slot}</div>
                      <div className="text-xs font-semibold text-[#F4F7FC]">{role.players}</div>
                      <p className="text-xs text-[#9BAAD0] leading-relaxed">{role.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 space-y-2.5 bg-[#121D3A]/25">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#F4F7FC]">
                  Impacto de Carlos Mendoza en el cuadro interior y alineación
                </h3>
              </div>
              <ul className="space-y-1.5 text-xs text-[#9BAAD0] leading-relaxed">
                {LEONES_INFIELD_NOTES.map((note) => (
                  <li key={note} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {leonesSubView === "matchups" && (
          <div className="divide-y divide-[#1D2B4E]">
            {/* Selector de rival para plan táctico */}
            <div className="p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#F4F7FC]">
                    Matriz de rendimiento 2026-2027 y plan de juego ante cada rival
                  </h3>
                  <p className="text-xs text-[#9BAAD0]">
                    Todas las muestras de lanzadores contra un rival específico son pequeñas (&lt; 15.0 IP); leer como tendencia junto a divisiones generales.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {LEONES_VS_RIVALS_2026.map((rival) => {
                  const active = rival.rivalId === selectedRivalMatchup;
                  return (
                    <button
                      key={rival.rivalId}
                      type="button"
                      onClick={() => setSelectedRivalMatchup(rival.rivalId)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                          : "bg-[#121D3A] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC] hover:border-[#2A3D6B]"
                      }`}
                    >
                      <TeamBadge teamId={rival.teamId} abbr={rival.rivalName.slice(0, 3).toUpperCase()} />
                      <span>{rival.rivalName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active rival gameLog + tactical plan */}
            <div className="p-4 bg-[#121D3A]/25 space-y-4">
              <div className="flex items-center gap-2.5">
                <TeamBadge teamId={activeMatchup.teamId} abbr={activeMatchup.rivalName.slice(0, 3).toUpperCase()} size="md" />
                <div>
                  <h4 className="text-sm font-semibold text-[#F4F7FC]">
                    Leones vs. {activeMatchup.rivalName} ({activeMatchup.rivalRecord})
                  </h4>
                  <p className="text-xs text-[#9BAAD0]">Desempeño real de los 4 refuerzos capitalinos frente a este club en 2026-2027.</p>
                </div>
              </div>

              <div className="overflow-x-auto border-t border-b border-[#1D2B4E]">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#1D2B4E] text-left text-[#9BAAD0]">
                      <th className="py-2 px-3 font-semibold">Reid Birlingmair (PD)</th>
                      <th className="py-2 px-3 font-semibold">Jesús Tinoco (PD)</th>
                      <th className="py-2 px-3 font-semibold">Saúl Terán (PD)</th>
                      <th className="py-2 px-3 font-semibold">Carlos Mendoza (INF, Z)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="tabular-nums font-mono text-[#F4F7FC]">
                      <td className="py-2.5 px-3 align-top">{activeMatchup.gameLog.birlingmair}</td>
                      <td className="py-2.5 px-3 align-top">{activeMatchup.gameLog.tinoco}</td>
                      <td className="py-2.5 px-3 align-top">{activeMatchup.gameLog.teran}</td>
                      <td className="py-2.5 px-3 align-top">{activeMatchup.gameLog.mendoza}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#FDB827]">
                  <Crosshair className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Claves tácticas para la serie</span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#9BAAD0] leading-relaxed">
                  {activeMatchup.planBullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2">
                      <span className="text-[#FDB827] font-bold leading-none mt-1">•</span>
                      <span className="max-w-prose">{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="px-4 py-3 text-xs text-[#9BAAD0] flex items-start gap-2">
              <Info className="w-4 h-4 text-[#FDB827] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{LEONES_REVERSAL_NOTE}</span>
            </div>
          </div>
        )}
      </section>

      {/* C. Radiografía de Rivales */}
      <section className="rounded-lg bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#1D2B4E] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#F4F7FC]">
                Radiografía de rivales
              </h2>
              <p className="text-xs text-[#9BAAD0]">
                Diagnóstico, picks con delta neto, alertas frente a Leones y brechas explotables en el Round Robin.
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Seleccionar rival"
            className="flex flex-wrap items-center gap-1.5"
          >
            {RIVALS_ANALYSIS_2026.map((rival) => {
              const active = rival.id === selectedRivalProfile;
              return (
                <button
                  key={rival.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedRivalProfile(rival.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                      : "bg-[#121D3A] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC] hover:border-[#2A3D6B]"
                  }`}
                >
                  <span>{rival.shortName}</span>
                  <span
                    className={`tabular-nums font-mono text-[11px] ${
                      active ? "text-[#070B19]/80" : "text-[#7082AD]"
                    }`}
                  >
                    {rival.grade}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active rival detail */}
        <div className="divide-y divide-[#1D2B4E]">
          {/* Header & diagnosis */}
          <div className="p-4 space-y-3 bg-[#121D3A]/25">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <TeamBadge teamId={activeRival.teamId} abbr={activeRival.abbr} size="md" />
                <div>
                  <h3 className="text-base font-semibold text-[#F4F7FC]">
                    {activeRival.teamName}
                  </h3>
                  <p className="text-xs text-[#9BAAD0]">
                    {activeRival.record} · {activeRival.standingLabel}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-[#9BAAD0]">
                  Puesto {activeRival.draftRank}.° del Draft
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-md border text-xs font-bold tabular-nums font-mono ${gradeBadgeClass(activeRival.grade)}`}
                >
                  {activeRival.grade}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#1D2B4E]">
              <div className="space-y-1">
                <h4 className="text-xs font-semibold text-[#34D399]">Fortalezas previas</h4>
                <p className="text-xs text-[#9BAAD0] leading-relaxed">{activeRival.strengths}</p>
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-semibold text-[#F87171]">Debilidades previas</h4>
                <p className="text-xs text-[#9BAAD0] leading-relaxed">{activeRival.weaknesses}</p>
              </div>
            </div>
          </div>

          {/* Picks table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#1D2B4E] bg-[#121D3A]/60 text-left text-xs text-[#9BAAD0]">
                  <th className="py-2.5 px-4 font-semibold">Ronda</th>
                  <th className="py-2.5 px-3 font-semibold">Refuerzo (Origen)</th>
                  <th className="py-2.5 px-3 font-semibold">Stats 2026-2027</th>
                  <th className="py-2.5 px-3 font-semibold">Métricas clave</th>
                  <th className="py-2.5 px-3 font-semibold">Sustituido</th>
                  <th className="py-2.5 px-4 font-semibold">Delta neto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2B4E]">
                {activeRival.picks.map((pick) => (
                  <tr key={pick.round} className="hover:bg-[#121D3A]/35 transition-colors">
                    <td className="py-2.5 px-4 align-top whitespace-nowrap">
                      <span className="font-bold tabular-nums font-mono text-[#FDB827] text-xs">
                        {pick.round}
                      </span>
                      <div className="text-[11px] text-[#7082AD]">{pick.type}</div>
                    </td>
                    <td className="py-2.5 px-3 align-top whitespace-nowrap">
                      <div className="font-semibold text-[#F4F7FC]">{pick.incoming}</div>
                      <div className="text-xs text-[#9BAAD0]">
                        {pick.posHand} {pick.origin !== "—" ? `· ${pick.origin}` : ""}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 align-top text-xs tabular-nums font-mono text-[#F4F7FC]">
                      {pick.stats}
                    </td>
                    <td className="py-2.5 px-3 align-top text-xs tabular-nums font-mono text-[#9BAAD0]">
                      {pick.keyMetrics}
                    </td>
                    <td className="py-2.5 px-3 align-top text-xs text-[#9BAAD0]">
                      {pick.outgoing}
                    </td>
                    <td className="py-2.5 px-4 align-top text-xs font-semibold text-[#F4F7FC]">
                      {pick.deltaNet}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Alerts vs Leones & Exploitable gaps */}
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#1D2B4E]">
            <div className="p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#F87171] shrink-0" aria-hidden="true" />
                <h4 className="text-sm font-semibold text-[#F4F7FC]">
                  Alertas críticas contra Leones (divisiones y duelos directos)
                </h4>
              </div>
              <div className="divide-y divide-[#1D2B4E] border-t border-[#1D2B4E]">
                {activeRival.leonesAlerts.map((alert) => (
                  <div key={alert.player} className="py-2.5 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          alert.danger ? "text-[#F87171]" : "text-[#F4F7FC]"
                        }`}
                      >
                        {alert.player}
                      </span>
                      {alert.danger && (
                        <span className="px-1.5 py-0.5 rounded bg-[#F87171]/15 border border-[#F87171]/30 text-[11px] font-semibold text-[#F87171]">
                          Peligro alto
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#9BAAD0] leading-relaxed tabular-nums font-mono">
                      {alert.splits}
                    </p>
                    <p className="text-xs text-[#F4F7FC]/90 leading-relaxed">
                      <strong>vs. Leones:</strong> {alert.vsLeones}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" aria-hidden="true" />
                  <h4 className="text-sm font-semibold text-[#F4F7FC]">
                    Qué mejoraron concretamente
                  </h4>
                </div>
                <ul className="space-y-1.5 text-xs text-[#9BAAD0] leading-relaxed">
                  {activeRival.improvements.map((imp) => (
                    <li key={imp} className="flex items-start gap-2">
                      <span className="text-[#34D399] font-bold leading-none mt-1">•</span>
                      <span>{imp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 pt-3 border-t border-[#1D2B4E]">
                <div className="flex items-center gap-2">
                  <Crosshair className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
                  <h4 className="text-sm font-semibold text-[#F4F7FC]">
                    Brechas que Leones puede atacar
                  </h4>
                </div>
                <ul className="space-y-1.5 text-xs text-[#9BAAD0] leading-relaxed">
                  {activeRival.exploitableGaps.map((gap) => (
                    <li key={gap} className="flex items-start gap-2">
                      <span className="text-[#FDB827] font-bold leading-none mt-1">•</span>
                      <span>{gap}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* D. Pie metodológico y constantes LVBP 2026-2027 */}
      <footer className="rounded-lg bg-[#0D152B] border border-[#1D2B4E] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1D2B4E] pb-3">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#F4F7FC]">
              Metodología y constantes reales LVBP 2026-2027
            </h2>
          </div>
          <span className="text-[11px] text-[#7082AD] tabular-nums font-mono">
            {DRAFT_2026_CONSTANTS.gamesCount} juegos · {DRAFT_2026_CONSTANTS.pa.toLocaleString("en-US")} PA · {DRAFT_2026_CONSTANTS.ip} IP · {DRAFT_2026_CONSTANTS.hr} HR
          </span>
        </div>

        <p className="text-xs text-[#9BAAD0] leading-relaxed">
          Fuente única: <strong className="text-[#F4F7FC]">{DRAFT_2026_CONSTANTS.sourceLabel}</strong>. {DRAFT_2026_CONSTANTS.coverageLabel}{" "}
          Se identifica con <strong className="text-[#FDB827]">[MP]</strong> toda muestra pequeña con menos de <strong className="text-[#F4F7FC]">15.0 IP</strong> (lanzadores) o menos de <strong className="text-[#F4F7FC]">15 PA</strong> (bateadores), así como el caso 0.0 IP de Ángel Obando y los cruces por rival.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-4 gap-y-2.5 pt-1">
          {DRAFT_2026_CONSTANTS.metrics.map((m) => (
            <div key={m.key} className="border-l-2 border-[#1D2B4E] pl-2.5">
              <div className="text-[11px] text-[#7082AD]">{m.key}</div>
              <div className="text-xs font-bold tabular-nums font-mono text-[#F4F7FC]">
                {m.value}
              </div>
              <div className="text-[11px] text-[#9BAAD0] truncate" title={m.note}>
                {m.note}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-[#1D2B4E] space-y-2">
          <p className="text-[11px] text-[#9BAAD0] tabular-nums font-mono">
            <strong className="text-[#F4F7FC]">Pesos wOBA:</strong> {DRAFT_2026_CONSTANTS.wobaWeights}
          </p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1 text-[11px] text-[#7082AD]">
            {DRAFT_2026_CONSTANTS.officialClarifications.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </div>
      </footer>
    </div>
  );
}
