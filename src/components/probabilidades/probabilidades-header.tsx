"use client";

import { Calendar as CalendarIcon, Sparkles, Download } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProbabilidadesHeaderProps {
  currentDate: string;
  onDateChange: (date: string) => void;
  onOpenSimulator: () => void;
  onOpenExport: () => void;
  maxDate?: string;
  featuredShortcut?: { date: string; label: string };
}

export function ProbabilidadesHeader({
  currentDate,
  onDateChange,
  onOpenSimulator,
  onOpenExport,
  maxDate = "2027-02-15",
  featuredShortcut,
}: ProbabilidadesHeaderProps) {
  return (
    <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center space-x-2 text-xs text-[#F4F7FC] bg-[#070B19] px-2.5 py-1.5 rounded-md border border-[#1D2B4E]">
            <CalendarIcon className="w-4 h-4 text-[#FDB827]" />
            <label htmlFor="probabilidades-date" className="font-semibold text-[#9BAAD0]">Jornada</label>
            <input
              id="probabilidades-date"
              type="date"
              value={currentDate}
              min="2026-10-12"
              max={maxDate}
              onChange={(e) => {
                if (e.target.value) onDateChange(e.target.value);
              }}
              className="bg-[#0D152B] border border-[#1D2B4E] rounded px-2 py-0.5 text-xs text-[#F4F7FC] tabular-data focus:outline-none focus:border-[#FDB827]"
            />
          </div>

          <div className="hidden sm:flex items-center space-x-1 text-xs">
            <button
              onClick={() => onDateChange("2026-10-12")}
              className={cn(
                "px-2.5 py-1 rounded-md transition-colors cursor-pointer",
                currentDate === "2026-10-12"
                  ? "bg-[#FDB827] text-[#070B19] font-bold"
                  : "bg-[#070B19] text-[#9BAAD0] hover:text-[#F4F7FC] border border-[#1D2B4E]"
              )}
            >
              12 Oct (Inaugural)
            </button>
            <button
              onClick={() => onDateChange("2026-10-13")}
              className={cn(
                "px-2.5 py-1 rounded-md transition-colors cursor-pointer",
                currentDate === "2026-10-13"
                  ? "bg-[#FDB827] text-[#070B19] font-bold"
                  : "bg-[#070B19] text-[#9BAAD0] hover:text-[#F4F7FC] border border-[#1D2B4E]"
              )}
            >
              13 Oct (Debut CAR)
            </button>
            {featuredShortcut && (
              <button
                onClick={() => onDateChange(featuredShortcut.date)}
                className={cn(
                  "px-2.5 py-1 rounded-md transition-colors cursor-pointer",
                  currentDate === featuredShortcut.date
                    ? "bg-[#FDB827] text-[#070B19] font-bold"
                    : "bg-[#070B19] text-[#9BAAD0] hover:text-[#F4F7FC] border border-[#1D2B4E]"
                )}
              >
                {featuredShortcut.label}
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenSimulator}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-md text-xs font-bold bg-[#121D3A] text-[#FDB827] hover:bg-[#101C38] border border-[#FDB827]/40 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Simulador de Juego</span>
          </button>

          <button
            onClick={onOpenExport}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-md text-xs font-bold bg-[#FDB827] text-[#070B19] hover:bg-[#E5A31A] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar Tarjeta HD</span>
          </button>
        </div>
      </div>
    </div>
  );
}
