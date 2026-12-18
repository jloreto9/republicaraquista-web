"use client";

import { Calendar as CalendarIcon, Sparkles, Download } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProbabilidadesHeaderProps {
  currentDate: string;
  onDateChange: (date: string) => void;
  onOpenSimulator: () => void;
  onOpenExport: () => void;
}

export function ProbabilidadesHeader({
  currentDate,
  onDateChange,
  onOpenSimulator,
  onOpenExport,
}: ProbabilidadesHeaderProps) {
  return (
    <div className="bg-[#0D152B] border border-[#1E2B4D] rounded-2xl p-4 sm:p-5 space-y-4 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center space-x-2 text-xs text-slate-300 bg-[#070B19] px-2.5 py-1.5 rounded-xl border border-[#1E2B4D]">
            <CalendarIcon className="w-4 h-4 text-[#FDB827]" />
            <label htmlFor="probabilidades-date" className="font-semibold text-slate-400">Jornada</label>
            <input
              id="probabilidades-date"
              type="date"
              value={currentDate}
              min="2026-10-12"
              max="2026-12-27"
              onChange={(e) => {
                if (e.target.value) onDateChange(e.target.value);
              }}
              className="bg-[#0D152B] border border-[#1E2B4D] rounded-lg px-2 py-0.5 text-xs text-slate-200 focus:outline-none focus:border-[#FDB827]"
            />
          </div>

          <div className="hidden sm:flex items-center space-x-1 text-[11px]">
            <button
              onClick={() => onDateChange("2026-10-12")}
              className={cn(
                "px-2.5 py-1 rounded-lg transition-colors font-mono",
                currentDate === "2026-10-12"
                  ? "bg-[#FDB827] text-[#070B19] font-bold"
                  : "bg-[#070B19] text-slate-400 hover:text-slate-200 border border-[#1E2B4D]"
              )}
            >
              12 Oct (Inaugural)
            </button>
            <button
              onClick={() => onDateChange("2026-10-13")}
              className={cn(
                "px-2.5 py-1 rounded-lg transition-colors font-mono",
                currentDate === "2026-10-13"
                  ? "bg-[#FDB827] text-[#070B19] font-bold"
                  : "bg-[#070B19] text-slate-400 hover:text-slate-200 border border-[#1E2B4D]"
              )}
            >
              13 Oct (Debut CAR)
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenSimulator}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#1E2B4D] text-[#FDB827] hover:bg-[#1E2B4D]/80 border border-[#FDB827]/30 transition-all shadow-[0_0_12px_rgba(253,184,39,0.1)]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Simulador de Juego</span>
          </button>

          <button
            onClick={onOpenExport}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#FDB827] text-[#070B19] hover:bg-[#E5A520] transition-colors shadow-md"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar Tarjeta HD</span>
          </button>
        </div>
      </div>
    </div>
  );
}
