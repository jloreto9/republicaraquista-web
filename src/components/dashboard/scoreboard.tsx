import Image from "next/image";
import { GameSummary } from "@/types/sports";
import { Calendar } from "lucide-react";

interface ScoreboardProps {
  games: GameSummary[];
}

export function Scoreboard({ games }: ScoreboardProps) {
  if (!games || games.length === 0) {
    return (
      <div className="p-8 text-center rounded-md bg-[#0D152B] border border-[#1D2B4E] text-[#9BAAD0] text-[13px]">
        No hay partidos recientes registrados para esta temporada.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold tracking-tight text-[#F4F7FC] flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
          <span>Últimos encuentros</span>
        </h2>
        <span className="text-[13px] text-[#7F91BD]">
          LVBP Temporada Oficial
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {games.map((game) => {
          const homeWon = game.homeScore > game.awayScore;
          const awayWon = game.awayScore > game.homeScore;

          return (
            <div
              key={game.id}
              className="p-3.5 rounded-md bg-[#0D152B] border border-[#1D2B4E] hover:border-[#2A3D6B] transition-colors flex flex-col justify-between"
            >
              {/* Header: Fecha y Estado */}
              <div className="flex items-center justify-between text-xs text-[#7F91BD] mb-2.5 pb-2 border-b border-[#1D2B4E] tabular-data">
                <span>{game.gameDate}</span>
                <span className="px-2 py-0.5 rounded bg-[#121D3A] border border-[#1D2B4E] text-[#9BAAD0] font-semibold">
                  {game.status}
                </span>
              </div>

              {/* Equipos y Marcador */}
              <div className="space-y-2">
                {/* Visitante */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-6 h-6 relative shrink-0">
                      <Image
                        src={game.awayTeamLogo}
                        alt={game.awayTeamName}
                        width={24}
                        height={24}
                        className="object-contain"
                      />
                    </div>
                    <span
                      className={`text-[13px] truncate ${
                        awayWon
                          ? "text-[#F4F7FC] font-bold"
                          : "text-[#9BAAD0] font-medium"
                      }`}
                    >
                      {game.awayTeamName}
                    </span>
                  </div>
                  <span
                    className={`font-display text-lg font-bold tabular-data shrink-0 ${
                      awayWon ? "text-[#FDB827]" : "text-[#7F91BD]"
                    }`}
                  >
                    {game.awayScore}
                  </span>
                </div>

                {/* Local */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-6 h-6 relative shrink-0">
                      <Image
                        src={game.homeTeamLogo}
                        alt={game.homeTeamName}
                        width={24}
                        height={24}
                        className="object-contain"
                      />
                    </div>
                    <span
                      className={`text-[13px] truncate ${
                        homeWon
                          ? "text-[#F4F7FC] font-bold"
                          : "text-[#9BAAD0] font-medium"
                      }`}
                    >
                      {game.homeTeamName}
                    </span>
                  </div>
                  <span
                    className={`font-display text-lg font-bold tabular-data shrink-0 ${
                      homeWon ? "text-[#FDB827]" : "text-[#7F91BD]"
                    }`}
                  >
                    {game.homeScore}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
