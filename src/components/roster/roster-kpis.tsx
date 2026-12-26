"use client";

import React from "react";
import { Users, Shield, Globe, Award } from "lucide-react";
import { WeeklyRosterMeta, RosterPlayer } from "@/data/roster-data";

interface RosterKpisProps {
  meta: WeeklyRosterMeta;
  players: RosterPlayer[];
}

export function RosterKpis({ meta, players }: RosterKpisProps) {
  const totalPitchers = players.filter((p) => p.positionCategory === "pitcher").length;
  const totalCatchers = players.filter((p) => p.positionCategory === "catcher").length;
  const totalInfielders = players.filter((p) => p.positionCategory === "infielder").length;
  const totalOutfielders = players.filter(
    (p) => p.positionCategory === "outfielder" || p.positionCategory === "utility"
  ).length;

  const criollos = players.filter((p) => p.origin === "criollo").length;
  const importados = players.filter((p) => p.origin === "importado").length;
  const rhp = players.filter((p) => p.positionCategory === "pitcher" && p.batsThrows.endsWith("D")).length;
  const lhp = players.filter((p) => p.positionCategory === "pitcher" && p.batsThrows.endsWith("Z")).length;
  const mlbCount = players.filter((p) => p.level === "MLB").length;
  const aaaCount = players.filter((p) => p.level === "AAA").length;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {/* 1. Plazas Habilitadas */}
      <div className="p-3.5 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex flex-col justify-between">
        <div className="flex items-center justify-between text-[#9BAAD0]">
          <span className="text-xs font-semibold">
            Plazas Semanales
          </span>
          <Users className="w-4 h-4 text-[#FDB827]" />
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="font-display text-2xl font-bold text-[#F4F7FC] tabular-data">
            {meta.totalActive}
          </span>
          <span className="text-xs text-[#9BAAD0] tabular-data">/ {meta.maxLimit}</span>
          <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            Completo
          </span>
        </div>
        <p className="text-[11px] text-[#9BAAD0] mt-1 truncate">
          Semana {meta.weekNumber} · {meta.officialDate}
        </p>
      </div>

      {/* 2. Origen: Criollos vs Importados */}
      <div className="p-3.5 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex flex-col justify-between">
        <div className="flex items-center justify-between text-[#9BAAD0]">
          <span className="text-xs font-semibold">
            Origen Plantilla
          </span>
          <Globe className="w-4 h-4 text-sky-400" />
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <div>
            <span className="font-display text-2xl font-bold text-[#F4F7FC] tabular-data">{criollos}</span>
            <span className="text-[11px] text-[#9BAAD0] ml-1">Criollos</span>
          </div>
          <div className="text-right">
            <span className="font-display text-2xl font-bold text-[#FDB827] tabular-data">{importados}</span>
            <span className="text-[11px] text-[#FDB827]/90 ml-1">Importados</span>
          </div>
        </div>
        <p className="text-[11px] text-[#9BAAD0] mt-1">
          Cuota de extranjeros al 100% (8 permitidos)
        </p>
      </div>

      {/* 3. Staff Monticular: RHP vs LHP */}
      <div className="p-3.5 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex flex-col justify-between">
        <div className="flex items-center justify-between text-[#9BAAD0]">
          <span className="text-xs font-semibold">
            Cuerpo de Pitcheo
          </span>
          <Shield className="w-4 h-4 text-[#FDB827]" />
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <div>
            <span className="font-display text-2xl font-bold text-[#F4F7FC] tabular-data">{totalPitchers}</span>
            <span className="text-[11px] text-[#9BAAD0] ml-1">Pitchers</span>
          </div>
          <div className="text-right text-xs tabular-data text-[#9BAAD0]">
            <span className="text-[#F4F7FC] font-bold">{rhp}</span> RHP ·{" "}
            <span className="text-[#FDB827] font-bold">{lhp}</span> LHP
          </div>
        </div>
        <p className="text-[11px] text-[#9BAAD0] mt-1 tabular-data">
          {totalCatchers} C · {totalInfielders} IF · {totalOutfielders} OF/UT
        </p>
      </div>

      {/* 4. Jerarquía y Nivel */}
      <div className="p-3.5 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex flex-col justify-between">
        <div className="flex items-center justify-between text-[#9BAAD0]">
          <span className="text-xs font-semibold">
            Experiencia y Nivel
          </span>
          <Award className="w-4 h-4 text-purple-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <div className="flex items-center gap-1">
            <span className="font-display text-2xl font-bold text-[#F4F7FC] tabular-data">{mlbCount}</span>
            <span className="text-[11px] text-[#9BAAD0]">MLB</span>
          </div>
          <span className="text-[#7F91BD]">•</span>
          <div className="flex items-center gap-1">
            <span className="font-display text-2xl font-bold text-[#FDB827] tabular-data">{aaaCount}</span>
            <span className="text-[11px] text-[#9BAAD0]">AAA</span>
          </div>
        </div>
        <p className="text-[11px] text-[#9BAAD0] mt-1 truncate">
          Sosa, Arias, Kent en róster activo
        </p>
      </div>
    </div>
  );
}
