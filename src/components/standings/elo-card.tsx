import Image from "next/image";
import { TeamStanding } from "@/types/sports";
import { Zap } from "lucide-react";

interface EloCardProps {
  standings: TeamStanding[];
}

export function EloCard({ standings }: EloCardProps) {
  const sortedByElo = [...standings].sort((a, b) => b.eloRating - a.eloRating);
  const maxElo = Math.max(...standings.map((s) => s.eloRating), 1600);
  const minElo = Math.min(...standings.map((s) => s.eloRating), 1400);

  return (
    <div className="rounded-md bg-[#0D152B] border border-[#1D2B4E] p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#1D2B4E] gap-2">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
            Power Rankings
          </h2>
        </div>
        <span className="text-xs text-[#7F91BD] tabular-data">
          Base dinámica (1500 prom.)
        </span>
      </div>

      <div className="space-y-2.5">
        {sortedByElo.map((team, idx) => {
          const isCaracas = team.teamId === 695;
          const percentage = Math.round(
            ((team.eloRating - minElo) / (maxElo - minElo || 1)) * 100
          );

          return (
            <div
              key={team.teamId}
              className={`p-3 rounded-md border transition-colors ${
                isCaracas
                  ? "bg-[#101C38] border-[#1D2B4E] border-l-[3px] border-l-[#FDB827]"
                  : "bg-[#070B19] border-[#1D2B4E]"
              }`}
            >
              <div className="flex items-center justify-between text-[13px] mb-1.5 tabular-data gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-5 text-center font-bold text-xs shrink-0 ${
                      idx === 0 ? "text-[#FDB827]" : "text-[#7F91BD]"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div className="w-5 h-5 relative shrink-0">
                    <Image
                      src={team.logoUrl}
                      alt={team.teamName}
                      width={20}
                      height={20}
                      className="object-contain"
                    />
                  </div>
                  <span
                    className={`font-semibold truncate ${
                      isCaracas ? "text-[#FDB827]" : "text-[#F4F7FC]"
                    }`}
                  >
                    {team.teamName}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[#7F91BD] text-xs">
                    {team.wins}-{team.losses}
                  </span>
                  <span
                    className={`font-bold ${
                      isCaracas ? "text-[#FDB827]" : "text-[#F4F7FC]"
                    }`}
                  >
                    {team.eloRating}
                  </span>
                </div>
              </div>

              <div className="w-full h-1.5 rounded-full bg-[#121D3A] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none ${
                    isCaracas ? "bg-[#FDB827]" : "bg-[#5A98D4]"
                  }`}
                  style={{ width: `${Math.max(percentage, 15)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
