"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TickerGame, TickerResponse } from "@/types/ticker";
import { useSeason } from "@/context/season-context";

export function LiveTicker() {
  const { modernSeason: season } = useSeason();
  const router = useRouter();
  const [games, setGames] = useState<TickerGame[]>([]);
  const [dateLabel, setDateLabel] = useState<string>("Jornada LVBP");
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const hasLiveRef = useRef<boolean>(false);
  const isFetchingRef = useRef<boolean>(false);
  const prevLiveGameIdsRef = useRef<Set<number>>(new Set());

  const fetchTicker = useCallback(async () => {
    if (isFetchingRef.current) return;
    if (
      typeof document !== "undefined" &&
      document.visibilityState === "hidden"
    ) {
      return;
    }

    try {
      isFetchingRef.current = true;
      const res = await fetch(`/api/ticker?season=${season}&v=2`);
      if (res.ok) {
        const json: TickerResponse = await res.json();
        if (json.success && json.games) {
          const liveToFinalDetected = json.games.some(
            (g) =>
              prevLiveGameIdsRef.current.has(g.gamePk) &&
              !g.isLive &&
              g.status === "Final"
          );
          prevLiveGameIdsRef.current = new Set(
            json.games.filter((g) => g.isLive === true).map((g) => g.gamePk)
          );
          hasLiveRef.current = json.games.some((g) => g.isLive);
          setGames((prev) => {
            const isSame =
              prev.length === json.games.length &&
              prev.every(
                (g, i) =>
                  g.id === json.games[i].id &&
                  g.statusLabel === json.games[i].statusLabel &&
                  g.isLive === json.games[i].isLive &&
                  g.homeTeam.score === json.games[i].homeTeam.score &&
                  g.awayTeam.score === json.games[i].awayTeam.score
              );
            return isSame ? prev : json.games;
          });
          if (json.dateLabel) setDateLabel(json.dateLabel);
          if (liveToFinalDetected) {
            router.refresh();
          }
        }
      }
    } catch (err) {
      console.error("Error al cargar ticker de partidos:", err);
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, [season, router]);

  useEffect(() => {
    let timerId: NodeJS.Timeout | null = null;
    let isMounted = true;

    const scheduleNext = () => {
      if (!isMounted) return;
      const intervalMs = hasLiveRef.current ? 60000 : 120000;
      timerId = setTimeout(async () => {
        await fetchTicker();
        scheduleNext();
      }, intervalMs);
    };

    const runCycle = async () => {
      await fetchTicker();
      scheduleNext();
    };

    timerId = setTimeout(() => {
      void runCycle();
    }, 0);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        if (timerId) clearTimeout(timerId);
        void runCycle();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMounted = false;
      if (timerId) clearTimeout(timerId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchTicker]);

  if (isLoading && games.length === 0) {
    return (
      <div className="h-9 w-full bg-[#0B1120] border-b border-white/[0.06] shrink-0">
        <div className="max-w-[1440px] mx-auto h-full px-4 xl:px-6 flex items-center gap-4 overflow-hidden">
          <div className="h-4 w-16 bg-[#11192E] rounded" />
          <div className="h-4 w-32 bg-[#11192E] rounded" />
          <div className="h-4 w-32 bg-[#11192E] rounded" />
          <div className="h-4 w-32 bg-[#11192E] rounded" />
        </div>
      </div>
    );
  }

  if (games.length === 0) {
    return null;
  }

  const hasLive = games.some((g) => g.isLive);

  return (
    <div
      role="region"
      aria-label="Marcador de la jornada LVBP"
      className="h-9 w-full bg-[#0B1120] border-b border-white/[0.06] shrink-0 z-30"
    >
      <div className="max-w-[1440px] mx-auto h-full px-4 xl:px-6 flex items-center overflow-x-auto no-scrollbar">
        <div className="flex items-center shrink-0 mr-3 pr-3 border-r border-white/[0.08]">
          {hasLive ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#11192E] border border-[var(--status-live)]/50 text-[var(--status-live)] text-xs font-semibold whitespace-nowrap">
              <span className="relative flex h-2 w-2">
                <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--status-live)] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--status-live)]" />
              </span>
              En vivo
            </span>
          ) : (
            <span className="text-xs font-semibold text-[var(--accent-gold)] whitespace-nowrap">
              {dateLabel.includes("Ayer") ? "Ayer · LVBP" : "Jornada LVBP"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs tabular-data">
          {games.map((g) => {
            const isCaracas = g.homeTeam.isLeones || g.awayTeam.isLeones;
            const awayWon = g.awayTeam.isWinner;
            const homeWon = g.homeTeam.isWinner;

            return (
              <Link
                key={g.id}
                href={`/game-center?gamePk=${g.gamePk}`}
                className={`flex items-center gap-2 px-2.5 py-0.5 rounded-md transition-colors shrink-0 border ${
                  g.isLive
                    ? "bg-[#11192E] border-[var(--status-live)]/50 hover:border-[var(--status-live)]"
                    : isCaracas
                    ? "bg-[#15213F] border-[#FDB827]/35 hover:border-[#FDB827]/70"
                    : "bg-[#11192E] border-white/[0.07] hover:border-white/[0.16]"
                }`}
              >
                {g.isLive ? (
                  <span className="text-xs font-semibold text-[var(--status-live)] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-live)]" />
                    {g.statusLabel}
                  </span>
                ) : (
                  <span className="text-xs text-[var(--ink-muted)] font-medium">
                    {g.statusLabel}
                  </span>
                )}

                <div className="flex items-center gap-1.5">
                  <span
                    className={
                      g.awayTeam.isLeones
                        ? "text-[var(--accent-gold)] font-semibold"
                        : awayWon
                        ? "text-[var(--ink-primary)] font-semibold"
                        : "text-[var(--ink-secondary)]"
                    }
                  >
                    {g.awayTeam.abbreviation}
                  </span>
                  <span
                    className={
                      awayWon
                        ? "text-[var(--ink-primary)] font-bold"
                        : g.awayTeam.isLeones
                        ? "text-[var(--accent-gold)] font-semibold"
                        : "text-[var(--ink-secondary)]"
                    }
                  >
                    {g.awayTeam.score}
                  </span>

                  <span className="text-[var(--ink-muted)]" aria-hidden="true">
                    –
                  </span>

                  <span
                    className={
                      homeWon
                        ? "text-[var(--ink-primary)] font-bold"
                        : g.homeTeam.isLeones
                        ? "text-[var(--accent-gold)] font-semibold"
                        : "text-[var(--ink-secondary)]"
                    }
                  >
                    {g.homeTeam.score}
                  </span>
                  <span
                    className={
                      g.homeTeam.isLeones
                        ? "text-[var(--accent-gold)] font-semibold"
                        : homeWon
                        ? "text-[var(--ink-primary)] font-semibold"
                        : "text-[var(--ink-secondary)]"
                    }
                  >
                    {g.homeTeam.abbreviation}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
