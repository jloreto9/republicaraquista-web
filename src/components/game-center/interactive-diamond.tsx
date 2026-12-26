"use client";

import { GameCenterBases, GameCenterPlayerMatchup } from "@/types/game-center";
import { User } from "lucide-react";

interface InteractiveDiamondProps {
  bases: GameCenterBases;
  batter: GameCenterPlayerMatchup | null;
  pitcher: GameCenterPlayerMatchup | null;
}

export function InteractiveDiamond({
  bases,
  batter,
  pitcher,
}: InteractiveDiamondProps) {
  const is1BOccupied = bases.first.occupied;
  const is2BOccupied = bases.second.occupied;
  const is3BOccupied = bases.third.occupied;

  return (
    <div className="relative flex flex-col items-center justify-center p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E] overflow-hidden min-h-[300px]">
      {/* Fondo Diamante SVG */}
      <svg
        viewBox="0 0 300 260"
        role="img"
        aria-label="Diamante de béisbol con corredores en base"
        className="w-full max-w-[280px] sm:max-w-[320px] h-auto select-none"
      >
        <defs>
          <radialGradient id="fieldGradient" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#121D3A" />
            <stop offset="100%" stopColor="#070B19" />
          </radialGradient>
        </defs>

        {/* Abanico exterior del campo */}
        <path
          d="M 150 230 L 30 110 A 170 170 0 0 1 270 110 Z"
          fill="url(#fieldGradient)"
          stroke="#1D2B4E"
          strokeWidth="1.5"
        />

        {/* Arco del Infield */}
        <path
          d="M 150 230 L 70 150 A 110 110 0 0 1 230 150 Z"
          fill="#121D3A"
          stroke="#2A3D6B"
          strokeWidth="1.5"
        />

        {/* Cuadro interior */}
        <path
          d="M 150 225 L 220 155 L 150 85 L 80 155 Z"
          fill="#0D152B"
          stroke="#3B4F80"
          strokeWidth="2"
          strokeDasharray="4 2"
        />

        {/* Líneas de foul */}
        <line x1="150" y1="225" x2="35" y2="110" stroke="#4A6199" strokeWidth="1.5" />
        <line x1="150" y1="225" x2="265" y2="110" stroke="#4A6199" strokeWidth="1.5" />

        {/* Montículo del lanzador */}
        <circle cx="150" cy="155" r="14" fill="#121D3A" stroke="#415891" strokeWidth="1.5" />
        <rect x="145" y="153" width="10" height="4" fill="#F4F7FC" rx="1" />

        {/* Plato de Home */}
        <polygon
          points="150,229 155,223 155,217 145,217 145,223"
          fill="#F4F7FC"
          stroke="#9BAAD0"
          strokeWidth="1"
        />

        {/* 2da Base */}
        <g transform="translate(150, 85) rotate(45)">
          <rect
            x="-9"
            y="-9"
            width="18"
            height="18"
            rx="2"
            fill={is2BOccupied ? "#FDB827" : "#121D3A"}
            stroke={is2BOccupied ? "#F4F7FC" : "#7F91BD"}
            strokeWidth={is2BOccupied ? "2" : "1.5"}
          />
        </g>

        {/* 3ra Base */}
        <g transform="translate(80, 155) rotate(45)">
          <rect
            x="-9"
            y="-9"
            width="18"
            height="18"
            rx="2"
            fill={is3BOccupied ? "#FDB827" : "#121D3A"}
            stroke={is3BOccupied ? "#F4F7FC" : "#7F91BD"}
            strokeWidth={is3BOccupied ? "2" : "1.5"}
          />
        </g>

        {/* 1ra Base */}
        <g transform="translate(220, 155) rotate(45)">
          <rect
            x="-9"
            y="-9"
            width="18"
            height="18"
            rx="2"
            fill={is1BOccupied ? "#FDB827" : "#121D3A"}
            stroke={is1BOccupied ? "#F4F7FC" : "#7F91BD"}
            strokeWidth={is1BOccupied ? "2" : "1.5"}
          />
        </g>
      </svg>

      {/* Corredores en base */}
      {is2BOccupied && bases.second.runnerName && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-[#FDB827] text-[#070B19] font-bold text-[11px] px-2 py-0.5 rounded border border-amber-300 flex items-center gap-1 whitespace-nowrap">
          <span>2B:</span>
          <span>{bases.second.runnerName}</span>
        </div>
      )}

      {is3BOccupied && bases.third.runnerName && (
        <div className="absolute top-[48%] left-2 bg-[#FDB827] text-[#070B19] font-bold text-[11px] px-2 py-0.5 rounded border border-amber-300 flex items-center gap-1 whitespace-nowrap">
          <span>3B:</span>
          <span className="truncate max-w-[90px]">{bases.third.runnerName}</span>
        </div>
      )}

      {is1BOccupied && bases.first.runnerName && (
        <div className="absolute top-[48%] right-2 bg-[#FDB827] text-[#070B19] font-bold text-[11px] px-2 py-0.5 rounded border border-amber-300 flex items-center gap-1 whitespace-nowrap">
          <span>1B:</span>
          <span className="truncate max-w-[90px]">{bases.first.runnerName}</span>
        </div>
      )}

      {/* Identificación de Bateador y Lanzador */}
      <div className="w-full grid grid-cols-2 gap-2 mt-2 pt-2.5 border-t border-[#1D2B4E] text-xs">
        <div className="flex items-center gap-2 bg-[#070B19] p-2 rounded-md border border-[#1D2B4E]">
          <div className="w-6 h-6 rounded-full bg-[#121D3A] flex items-center justify-center text-[#9BAAD0] shrink-0">
            <User className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <div className="overflow-hidden">
            <div className="text-[11px] text-[#7F91BD] font-semibold flex items-center gap-1">
              <span>Lanzador</span>
              <span className="text-[#FDB827]">({pitcher?.side || "D"})</span>
            </div>
            <p className="font-semibold text-[#F4F7FC] truncate text-xs">
              {pitcher?.name || "En espera"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-[#070B19] p-2 rounded-md border border-[#1D2B4E]">
          <div className="w-6 h-6 rounded-full bg-[#121D3A] flex items-center justify-center text-[#FDB827] shrink-0">
            <User className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <div className="overflow-hidden">
            <div className="text-[11px] text-[#7F91BD] font-semibold flex items-center gap-1">
              <span>Al bate</span>
              <span className="text-[#FDB827]">({batter?.side || "D"})</span>
            </div>
            <p className="font-semibold text-[#F4F7FC] truncate text-xs">
              {batter?.name || "En espera"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
