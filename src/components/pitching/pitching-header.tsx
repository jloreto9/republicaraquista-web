"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Download, Calendar, Shield, Zap, Loader2, Clock } from "lucide-react";
import { PitcherProfile, PitcherGameLog, TimeMode } from "@/types/pitching";
import { getMlbFallbackHeadshotUrl } from "@/lib/pitching-constants";

interface PitchingHeaderProps {
  pitcher: PitcherProfile;
  branch: "lvbp" | "mlb";
  onChangeBranch: (b: "lvbp" | "mlb") => void;
  timeMode: TimeMode;
  onChangeTimeMode: (m: TimeMode) => void;
  season: number;
  onChangeSeason: (s: number) => void;
  phase: string;
  onChangePhase: (p: string) => void;
  gameLogs: PitcherGameLog[];
  selectedGamePk: number;
  onSelectGamePk: (pk: number) => void;
  onDownloadCard: () => void;
  isDownloadingCard: boolean;
}

export function PitchingHeader({
  pitcher,
  branch,
  onChangeBranch,
  timeMode,
  onChangeTimeMode,
  season,
  onChangeSeason,
  phase,
  onChangePhase,
  gameLogs,
  selectedGamePk,
  onSelectGamePk,
  onDownloadCard,
  isDownloadingCard,
}: PitchingHeaderProps) {
  const selectedLog = gameLogs.find((l) => l.gamePk === selectedGamePk) || gameLogs[0];
  const fallbackHeadshot = pitcher.mlbPhotoUrl || getMlbFallbackHeadshotUrl(pitcher.id);
  const [imgSrc, setImgSrc] = useState<string>(pitcher.photoUrl || fallbackHeadshot);

  useEffect(() => {
    setImgSrc(pitcher.photoUrl || fallbackHeadshot);
  }, [pitcher.id, pitcher.photoUrl, fallbackHeadshot]);

  return (
    <div className="w-full bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 sm:p-5 flex flex-col gap-4">
      {/* Top row: Avatar + Profile Info + Branch Selector + Download Button */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Pitcher Info */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-md overflow-hidden bg-white border border-[#FDB827]/40 p-1 shrink-0 relative">
            <Image
              src={imgSrc}
              alt={pitcher.name}
              fill
              className="object-cover rounded-md"
              unoptimized
              onError={() => {
                if (imgSrc !== fallbackHeadshot) {
                  setImgSrc(fallbackHeadshot);
                }
              }}
            />
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F7FC] tracking-tight">
                {pitcher.name}
              </h2>
              {pitcher.hasCaracasHistory ? (
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#101C38] text-[#FDB827] border border-[#FDB827]/50 font-bold flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  Leones del Caracas
                </span>
              ) : pitcher.hasLvbpHistory && pitcher.lvbpTeamName ? (
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#121D3A] text-cyan-300 border border-cyan-400/40 font-bold flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  {pitcher.lvbpTeamName}
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-2 mt-1 text-xs text-[#9BAAD0] flex-wrap">
              <span className="font-semibold text-[#F4F7FC]">{pitcher.team}</span>
              <span>•</span>
              <span className="tabular-data bg-[#121D3A] px-1.5 py-0.5 rounded text-[11px] text-[#F4F7FC] border border-[#1D2B4E]">
                {pitcher.position} ({pitcher.throws}HP)
              </span>
              <span>•</span>
              <span className="tabular-data text-[#9BAAD0] text-[11px]">MLB ID: #{pitcher.id}</span>
              <span>•</span>
              <Link
                href={`/individuales?tab=splits&player=${pitcher.id}&type=pitcher`}
                title={`Ver splits de ${pitcher.name}`}
                className="text-[11px] px-2 py-0.5 rounded-md bg-[#FDB827]/10 text-[#FDB827] border border-[#FDB827]/30 font-bold hover:bg-[#FDB827]/20 transition-colors flex items-center gap-1"
              >
                <Zap className="w-2.5 h-2.5 text-[#FDB827]" />
                <span>Splits</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Branch Toggle & Download HD Button */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end flex-wrap">
          {/* Branch Toggle */}
          <div className="flex items-center bg-[#070B19] p-1 rounded-md border border-[#1D2B4E] shrink-0">
            <button
              onClick={() => onChangeBranch("lvbp")}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                branch === "lvbp"
                  ? "bg-[#121D3A] text-[#FDB827] border border-[#FDB827]/40"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              LVBP (8 Equipos)
            </button>
            <button
              onClick={() => onChangeBranch("mlb")}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                branch === "mlb"
                  ? "bg-[#FDB827] text-[#070B19] font-bold"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              MLB (Statcast)
            </button>
          </div>

          {/* Download HD Card */}
          <button
            onClick={onDownloadCard}
            disabled={isDownloadingCard || (!selectedLog && timeMode === "game")}
            className="px-3.5 py-2 rounded-md bg-[#FDB827] hover:bg-[#E5A31A] text-[#070B19] font-bold text-xs flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer"
          >
            {isDownloadingCard ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#070B19]" />
            ) : (
              <Download className="w-4 h-4 text-[#070B19]" />
            )}
            <span>Descargar PNG HD (3:4)</span>
          </button>
        </div>
      </div>

      {/* Bottom controls: TimeMode Toggle + Season + Phase + Game Log Selector */}
      <div className="pt-3 border-t border-[#1D2B4E] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Left Side: TimeMode + Season + Phase */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Time Mode Switcher */}
          <div className="flex items-center bg-[#070B19] p-1 rounded-md border border-[#1D2B4E] shrink-0">
            <button
              onClick={() => onChangeTimeMode("game")}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                timeMode === "game"
                  ? "bg-[#121D3A] text-[#FDB827] border border-[#FDB827]/40"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Salida Individual
            </button>
            <button
              onClick={() => onChangeTimeMode("season")}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                timeMode === "season"
                  ? "bg-[#FDB827] text-[#070B19] font-bold"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Temporada Completa
            </button>
          </div>

          {/* Season Picker */}
          <div className="flex items-center gap-1.5 bg-[#070B19] px-2.5 py-1.5 rounded-md border border-[#1D2B4E]">
            <span className="text-[11px] text-[#9BAAD0] font-medium">Temporada:</span>
            <select
              value={season}
              onChange={(e) => onChangeSeason(Number(e.target.value))}
              className="bg-transparent text-[#F4F7FC] text-xs font-bold tabular-data focus:outline-none cursor-pointer"
            >
              <option value={2026} className="bg-[#070B19]">2026</option>
              <option value={2025} className="bg-[#070B19]">2025</option>
              <option value={2024} className="bg-[#070B19]">2024</option>
              <option value={2023} className="bg-[#070B19]">2023</option>
              <option value={2022} className="bg-[#070B19]">2022</option>
            </select>
          </div>

          {/* Phase Picker (LVBP only) */}
          {branch === "lvbp" && (
            <div className="flex items-center gap-1.5 bg-[#070B19] px-2.5 py-1.5 rounded-md border border-[#1D2B4E]">
              <span className="text-[11px] text-[#9BAAD0] font-medium">Fase:</span>
              <select
                value={phase}
                onChange={(e) => onChangePhase(e.target.value)}
                className="bg-transparent text-[#F4F7FC] text-xs font-medium focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-[#070B19]">Todas las Fases</option>
                <option value="R" className="bg-[#070B19]">Temporada Regular</option>
                <option value="D" className="bg-[#070B19]">Play-In</option>
                <option value="L" className="bg-[#070B19]">Round Robin</option>
                <option value="F" className="bg-[#070B19]">Serie Final</option>
              </select>
            </div>
          )}
        </div>

        {/* Right Side: Conditional Game Log Selector vs Season Summary Badge */}
        <div className="flex items-center gap-2 flex-1 max-w-xl justify-end">
          {timeMode === "game" ? (
            <>
              <span className="text-[11px] text-[#9BAAD0] shrink-0 font-medium hidden sm:inline">
                Salida:
              </span>
              <select
                value={selectedGamePk || ""}
                onChange={(e) => onSelectGamePk(Number(e.target.value))}
                className="w-full bg-[#070B19] border border-[#1D2B4E] focus:border-[#FDB827] text-[#F4F7FC] text-xs rounded-md px-3 py-2 focus:outline-none cursor-pointer font-medium truncate"
              >
                {gameLogs.length === 0 ? (
                  <option value="" disabled className="bg-[#070B19]">
                    Sin salidas registradas en esta temporada
                  </option>
                ) : (
                  gameLogs.map((log) => {
                    const decBadge = log.decision ? `[${log.decision}] ` : "";
                    const gsv2Text =
                      log.isStarter && typeof log.gsv2 === "number"
                        ? `, GSv2 ${log.gsv2}`
                        : "";
                    return (
                      <option key={log.gamePk} value={log.gamePk} className="bg-[#070B19]">
                        {log.date} vs {log.opponent} • {decBadge}
                        {log.role} ({log.ip} IP, {log.er} CL, {log.so} K, {log.pitches}P{gsv2Text})
                      </option>
                    );
                  })
                )}
              </select>
            </>
          ) : (
            <div className="w-full bg-[#121D3A] border border-[#FDB827]/40 px-3.5 py-2 rounded-md text-xs text-[#FDB827] font-semibold flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="tabular-data">Consolidado Temporada {season} ({gameLogs.length} Salidas)</span>
              </span>
              <span className="text-[11px] text-[#9BAAD0] hidden sm:inline">
                Repertorio, splits y métricas PBP reales
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
