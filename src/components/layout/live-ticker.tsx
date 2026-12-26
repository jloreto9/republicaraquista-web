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

    // Carga inicial en macrotarea para cumplir las reglas de React 19 y limpiar en unmount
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
      <div className="h-9 w-full bg-[var(--surface-canvas)] border-b border-[var(--border-subtle)] flex items-center px-4 overflow-hidden shrink-0">
        <div className="flex items-center gap-4 w-full">
          <div className="h-4 w-14 bg-[var(--surface-raised)] rounded" />
          <div className="h-4 w-32 bg-[var(--surface-raised)] rounded" />
          <div className="h-4 w-32 bg-[var(--surface-raised)] rounded" />
          <div className="h-4 w-32 bg-[var(--surface-raised)] rounded" />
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
      className="h-9 w-full bg-[var(--surface-canvas)] border-b border-[var(--border-subtle)] flex items-center px-3 sm:px-4 overflow-x-auto shrink-0 z-30"
    >
      <div className="flex items-center shrink-0 mr-3 pr-3 border-r border-[var(--border-subtle)]">
        {hasLive ? (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[var(--surface-raised)] border border-[var(--status-live)]/50 text-[var(--status-live)] text-[13px] font-semibold">
            <span className="relative flex h-2 w-2">
              <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--status-live)] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--status-live)]" />
            </span>
            En vivo
          </span>
        ) : (
          <span className="text-[13px] font-semibold text-[var(--accent-gold)] whitespace-nowrap">
            {dateLabel.includes("Ayer") ? "Ayer · LVBP" : "Jornada LVBP"}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 text-[13px] tabular-data">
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
                  ? "bg-[var(--surface-raised)] border-[var(--status-live)]/50 hover:border-[var(--status-live)]"
                  : isCaracas
                  ? "bg-[var(--surface-row-caracas)] border-[var(--accent-gold)]/40 hover:border-[var(--accent-gold)]"
                  : "bg-[var(--surface-raised)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
              }`}
            >
              {g.isLive ? (
                <span className="text-[13px] font-semibold text-[var(--status-live)] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-live)]" />
                  {g.statusLabel}
                </span>
              ) : (
                <span className="text-[13px] text-[var(--ink-muted)] font-medium">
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
  );
}
