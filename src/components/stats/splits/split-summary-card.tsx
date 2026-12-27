"use client";

import React, { useMemo, useState } from "react";
import {
  PitcherSplitRow,
  PlayerLeverageResult,
  PlayerSplitRow,
  PlayerSplitsProfile,
} from "@/types/player-splits";
import { AlertTriangle, Check, Copy, Loader2 } from "lucide-react";

const MIN_RELIABLE_SAMPLE = 20;

type SummaryChipId =
  | "vs_l"
  | "vs_r"
  | "risp"
  | "risp2"
  | "high_li"
  | "vs_l_risp"
  | "vs_r_risp";

interface ChipDef {
  id: SummaryChipId;
  label: string;
  questionTail: string;
  needsPbp: boolean;
}

const BATTER_CHIPS: ChipDef[] = [
  { id: "vs_l", label: "vs Zurdo", questionTail: "ante lanzadores zurdos", needsPbp: false },
  { id: "vs_r", label: "vs Derecho", questionTail: "ante lanzadores derechos", needsPbp: false },
  { id: "risp", label: "Con RISP", questionTail: "con corredores en posición anotadora", needsPbp: false },
  { id: "risp2", label: "RISP · 2 Outs", questionTail: "con RISP y 2 outs", needsPbp: false },
  { id: "high_li", label: "Alta Presión", questionTail: "en momentos de alta presión", needsPbp: true },
  { id: "vs_l_risp", label: "vs Zurdo + RISP", questionTail: "ante zurdos con RISP", needsPbp: true },
  { id: "vs_r_risp", label: "vs Derecho + RISP", questionTail: "ante derechos con RISP", needsPbp: true },
];

const PITCHER_CHIPS: ChipDef[] = [
  { id: "vs_l", label: "vs Zurdos", questionTail: "ante bateadores zurdos", needsPbp: false },
  { id: "vs_r", label: "vs Derechos", questionTail: "ante bateadores derechos", needsPbp: false },
  { id: "risp", label: "Con RISP", questionTail: "con corredores en posición anotadora", needsPbp: false },
  { id: "risp2", label: "RISP · 2 Outs", questionTail: "con RISP y 2 outs", needsPbp: false },
  { id: "high_li", label: "Alta Presión", questionTail: "en momentos de alta presión", needsPbp: true },
  { id: "vs_l_risp", label: "vs Zurdos + RISP", questionTail: "ante zurdos con RISP", needsPbp: true },
  { id: "vs_r_risp", label: "vs Derechos + RISP", questionTail: "ante derechos con RISP", needsPbp: true },
];

interface SplitSummaryCardProps {
  profile: PlayerSplitsProfile;
  leverageData: PlayerLeverageResult | null;
  leverageLoading: boolean;
  leverageError: string | null;
}

function findRowByText<T extends { splitName: string; badge?: string }>(
  rows: T[] | undefined,
  predicate: (label: string) => boolean
): T | null {
  if (!rows || rows.length === 0) return null;
  return (
    rows.find((row) =>
      predicate(`${row.splitName} ${row.badge ?? ""}`.toLowerCase())
    ) ?? null
  );
}

function seasonLabel(season: number): string {
  return `${season}–${String(season + 1).slice(-2)}`;
}

export function SplitSummaryCard({
  profile,
  leverageData,
  leverageLoading,
  leverageError,
}: SplitSummaryCardProps) {
  const isPitcher = profile.type === "pitcher";
  const chips = isPitcher ? PITCHER_CHIPS : BATTER_CHIPS;
  const [selectedId, setSelectedId] = useState<SummaryChipId>("risp");
  const [copied, setCopied] = useState(false);

  const activeChip = chips.find((c) => c.id === selectedId) ?? chips[0];

  const resolvedBatterRow = useMemo((): PlayerSplitRow | null => {
    if (isPitcher) return null;
    switch (selectedId) {
      case "vs_l":
        return findRowByText(profile.platoonSplits, (s) => s.includes("zurdo") || s.includes("lhp"));
      case "vs_r":
        return findRowByText(profile.platoonSplits, (s) => s.includes("derecho") || s.includes("rhp"));
      case "risp":
        return findRowByText(
          profile.situationalSplits,
          (s) => s.includes("risp") && !s.includes("2 out")
        );
      case "risp2":
        return findRowByText(
          profile.situationalSplits,
          (s) => s.includes("risp") && s.includes("2 out")
        );
      case "high_li":
        return leverageData?.batterRows?.find((r) => r.tier === "high") ?? null;
      case "vs_l_risp":
        return findRowByText(
          leverageData?.crossSplits?.batterRows,
          (s) => s.includes("zurdo") || s.includes("lhp")
        );
      case "vs_r_risp":
        return findRowByText(
          leverageData?.crossSplits?.batterRows,
          (s) => s.includes("derecho") || s.includes("rhp")
        );
    }
  }, [isPitcher, selectedId, profile, leverageData]);

  const resolvedPitcherRow = useMemo((): PitcherSplitRow | null => {
    if (!isPitcher) return null;
    switch (selectedId) {
      case "vs_l":
        return findRowByText(profile.pitcherPlatoonSplits, (s) => s.includes("zurdo") || s.includes("lhb"));
      case "vs_r":
        return findRowByText(profile.pitcherPlatoonSplits, (s) => s.includes("derecho") || s.includes("rhb"));
      case "risp":
        return findRowByText(
          profile.pitcherSituationalSplits,
          (s) => s.includes("risp") && !s.includes("2 out")
        );
      case "risp2":
        return findRowByText(
          profile.pitcherSituationalSplits,
          (s) => s.includes("risp") && s.includes("2 out")
        );
      case "high_li":
        return leverageData?.pitcherRows?.find((r) => r.tier === "high") ?? null;
      case "vs_l_risp":
        return findRowByText(
          leverageData?.crossSplits?.pitcherRows,
          (s) => s.includes("zurdo") || s.includes("lhb")
        );
      case "vs_r_risp":
        return findRowByText(
          leverageData?.crossSplits?.pitcherRows,
          (s) => s.includes("derecho") || s.includes("rhb")
        );
    }
  }, [isPitcher, selectedId, profile, leverageData]);

  const isWaitingPbp = activeChip.needsPbp && leverageLoading;
  const pbpFailed = activeChip.needsPbp && !leverageLoading && Boolean(leverageError);

  const sampleSize = isPitcher
    ? (resolvedPitcherRow?.bf ?? 0)
    : (resolvedBatterRow?.pa ?? 0);
  const sampleUnit = isPitcher ? "BF" : "PA";
  const hasRow = isPitcher ? Boolean(resolvedPitcherRow) : Boolean(resolvedBatterRow);
  const isSmallSample = hasRow && sampleSize > 0 && sampleSize < MIN_RELIABLE_SAMPLE;

  const questionText = isPitcher
    ? `¿Cómo lanza ${profile.playerName} ${activeChip.questionTail}?`
    : `¿Cómo batea ${profile.playerName} ${activeChip.questionTail}?`;

  const headlineText = useMemo(() => {
    if (!hasRow || sampleSize === 0) return "";
    if (!isPitcher && resolvedBatterRow) {
      return `${resolvedBatterRow.avg} / ${resolvedBatterRow.obp} / ${resolvedBatterRow.slg} · ${resolvedBatterRow.ops} OPS`;
    }
    if (isPitcher && resolvedPitcherRow) {
      const eraText =
        resolvedPitcherRow.eraAvailable !== false && resolvedPitcherRow.ip > 0
          ? `${resolvedPitcherRow.era} ERA`
          : "ERA —";
      return `${eraText} · ${resolvedPitcherRow.whip} WHIP · ${resolvedPitcherRow.baa} BAA`;
    }
    return "";
  }, [hasRow, sampleSize, isPitcher, resolvedBatterRow, resolvedPitcherRow]);

  const sublineText = useMemo(() => {
    if (!hasRow || sampleSize === 0) return "";
    if (!isPitcher && resolvedBatterRow) {
      return `${resolvedBatterRow.h} H en ${resolvedBatterRow.ab} AB (${resolvedBatterRow.pa} PA), ${resolvedBatterRow.hr} HR, ${resolvedBatterRow.rbi} CI · Temp. ${seasonLabel(profile.season)}`;
    }
    if (isPitcher && resolvedPitcherRow) {
      return `${resolvedPitcherRow.ipDisplay} IP (${resolvedPitcherRow.bf ?? 0} BF), ${resolvedPitcherRow.so} K, ${resolvedPitcherRow.bb} BB, ${resolvedPitcherRow.h} H · Temp. ${seasonLabel(profile.season)}`;
    }
    return "";
  }, [hasRow, sampleSize, isPitcher, resolvedBatterRow, resolvedPitcherRow, profile.season]);

  async function handleCopy() {
    if (!headlineText) return;
    const shareText = `${questionText}\n${headlineText}\n${sublineText}${
      isSmallSample ? ` (Muestra pequeña: ${sampleSize} ${sampleUnit})` : ""
    }\nRepública Caraquista`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      aria-label="Resumen rápido de splits"
      className="rounded-md bg-[#0D152B] border border-[#1D2B4E] overflow-hidden"
    >
      <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-[#1D2B4E] flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-50 leading-snug">
            {questionText}
          </h3>
          <p className="text-xs text-[#9BAAD0] mt-0.5">
            {activeChip.needsPbp
              ? `Calculado jugada a jugada (PBP) · Temp. ${seasonLabel(profile.season)}`
              : `Splits oficiales de temporada · Temp. ${seasonLabel(profile.season)}`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          disabled={!headlineText || isWaitingPbp}
          className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#1D2B4E] text-xs font-medium text-slate-200 hover:bg-[#131E3D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Copiar resumen"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Copiado</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-300" />
              <span className="hidden sm:inline">Copiar</span>
            </>
          )}
        </button>
      </div>

      {/* Chips de consulta 1-clic */}
      <div className="px-4 py-2.5 sm:px-5 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-[#1D2B4E]/70 bg-[#070B19]/40">
        {chips.map((chip) => {
          const isActive = chip.id === selectedId;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                setSelectedId(chip.id);
                setCopied(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                isActive
                  ? "bg-[#FDB827] text-[#070B19] border-[#FDB827] font-bold"
                  : "bg-transparent text-slate-300 border-[#1D2B4E] hover:bg-[#131E3D] hover:text-slate-100"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Cuerpo: titular de respuesta + métricas */}
      <div className="px-4 py-4 sm:px-5 sm:py-5">
        {isWaitingPbp ? (
          <div className="flex items-center gap-2.5 text-xs text-slate-300 py-3">
            <Loader2 className="w-4 h-4 text-[#FDB827] animate-spin shrink-0" />
            <span>Calculando cruce real jugada a jugada...</span>
          </div>
        ) : pbpFailed ? (
          <p className="text-xs text-rose-300 py-2">
            No se pudo cargar el desglose jugada a jugada para esta consulta.
          </p>
        ) : !hasRow || sampleSize === 0 ? (
          <p className="text-sm text-slate-300 py-2">
            Sin apariciones registradas en este split para la temporada {seasonLabel(profile.season)}.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
              <div className="tabular-nums text-2xl sm:text-3xl font-black tracking-tight text-[#FDB827]">
                {headlineText}
              </div>

              {isSmallSample && (
                <div className="inline-flex items-center gap-1.5 self-start text-xs font-medium text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Muestra pequeña ({sampleSize} {sampleUnit})
                  </span>
                </div>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-300 max-w-prose">
              {sublineText}
            </p>

            {/* Tira de métricas sin tarjetas anidadas */}
            {!isPitcher && resolvedBatterRow ? (
              <dl className="grid grid-cols-3 sm:grid-cols-6 gap-x-4 gap-y-3 pt-3 border-t border-[#1D2B4E]/80 tabular-nums">
                <div>
                  <dt className="text-[11px] text-[#9BAAD0]">PA</dt>
                  <dd className="text-sm font-bold text-slate-100">{resolvedBatterRow.pa}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#9BAAD0]">AB</dt>
                  <dd className="text-sm font-bold text-slate-100">{resolvedBatterRow.ab}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#9BAAD0]">H</dt>
                  <dd className="text-sm font-bold text-slate-100">{resolvedBatterRow.h}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#9BAAD0]">HR</dt>
                  <dd className="text-sm font-bold text-[#FDB827]">{resolvedBatterRow.hr}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#9BAAD0]">CI</dt>
                  <dd className="text-sm font-bold text-slate-100">{resolvedBatterRow.rbi}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#9BAAD0]">BB / K</dt>
                  <dd className="text-sm font-bold text-slate-100">
                    {resolvedBatterRow.bb} / {resolvedBatterRow.so}
                  </dd>
                </div>
              </dl>
            ) : resolvedPitcherRow ? (
              <dl className="grid grid-cols-3 sm:grid-cols-6 gap-x-4 gap-y-3 pt-3 border-t border-[#1D2B4E]/80 tabular-nums">
                <div>
                  <dt className="text-[11px] text-[#9BAAD0]">IP</dt>
                  <dd className="text-sm font-bold text-slate-100">{resolvedPitcherRow.ipDisplay}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#9BAAD0]">BF</dt>
                  <dd className="text-sm font-bold text-slate-100">{resolvedPitcherRow.bf ?? 0}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#9BAAD0]">K</dt>
                  <dd className="text-sm font-bold text-[#FDB827]">{resolvedPitcherRow.so}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#9BAAD0]">BB</dt>
                  <dd className="text-sm font-bold text-slate-100">{resolvedPitcherRow.bb}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#9BAAD0]">K/9</dt>
                  <dd className="text-sm font-bold text-slate-100">{resolvedPitcherRow.kPer9}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#9BAAD0]">HR</dt>
                  <dd className="text-sm font-bold text-slate-100">{resolvedPitcherRow.hr}</dd>
                </div>
              </dl>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
