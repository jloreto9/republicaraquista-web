"use client";

import { useState, useEffect, useCallback, useRef, useSyncExternalStore } from "react";
import { GameCenterData } from "@/types/game-center";
import { GameHeroMatchup } from "./game-hero-matchup";
import { LiveCount } from "./live-count";
import { InteractiveDiamond } from "./interactive-diamond";
import { CurrentMatchupCard } from "./current-matchup-card";
import { GameWinProbabilityCard } from "./game-win-probability-card";
import { LinescoreTable } from "./linescore-table";
import { PlayByPlayFeed } from "./play-by-play-feed";
import { BoxscoreLineupsTab } from "./boxscore-lineups-tab";
import { StadiumBroadcastTab } from "./stadium-broadcast-tab";
import { ScorecardTab } from "./scorecard-tab";
import {
  LayoutGrid,
  Users,
  Radio,
  Bell,
  BellRing,
  Check,
  Volume2,
  ClipboardList,
} from "lucide-react";
import {
  isPushNotificationSupported,
  subscribeToPush,
  getNotificationPermission,
} from "@/lib/push-client";

interface GameCenterViewProps {
  initialData: GameCenterData;
}

type GameCenterTab = "gamecast" | "boxscore" | "scorecard" | "stadium";

export function GameCenterView({ initialData }: GameCenterViewProps) {
  const [gameData, setGameData] = useState<GameCenterData>(initialData);
  const [selectedGamePk, setSelectedGamePk] = useState<number>(initialData.gamePk);
  const [activeTab, setActiveTab] = useState<GameCenterTab>("gamecast");
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [pushPermissionOverride, setPushPermissionOverride] =
    useState<NotificationPermission | null>(null);
  const [isSubscribing, setIsSubscribing] = useState<boolean>(false);
  const [notificationSuccess, setNotificationSuccess] = useState<boolean>(false);

  const pushSupported = isClient && isPushNotificationSupported();
  const pushPermission: NotificationPermission =
    pushPermissionOverride ??
    (pushSupported ? getNotificationPermission() : "default");

  const prevScoreRef = useRef<{
    gamePk: number;
    homeScore: number;
    awayScore: number;
  }>({
    gamePk: initialData.gamePk,
    homeScore: initialData.homeTeam.score,
    awayScore: initialData.awayTeam.score,
  });

  const handleEnableNotifications = async () => {
    setIsSubscribing(true);
    try {
      const res = await subscribeToPush(
        {
          game_status: true,
          scoring_plays: true,
          extra_innings: true,
          news_roster: true,
        },
        true
      );

      if (res.success) {
        setPushPermissionOverride("granted");
        setNotificationSuccess(true);
        setTimeout(() => setNotificationSuccess(false), 4000);
      }
    } catch (err) {
      console.error("Error al activar notificaciones en Game Center:", err);
    } finally {
      setIsSubscribing(false);
    }
  };

  const fetchGame = useCallback(async (pk: number) => {
    setIsRefreshing(true);
    try {
      const res = await fetch(`/api/game-center?gamePk=${pk}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          const newData: GameCenterData = json.data;

          if (
            prevScoreRef.current.gamePk === pk &&
            (newData.homeTeam.score > prevScoreRef.current.homeScore ||
              newData.awayTeam.score > prevScoreRef.current.awayScore)
          ) {
            const isHomeLeones = newData.homeTeam.isLeones;
            const leonesScored = isHomeLeones
              ? newData.homeTeam.score > prevScoreRef.current.homeScore
              : newData.awayTeam.score > prevScoreRef.current.awayScore;

            const scoringTeamName = isHomeLeones
              ? newData.homeTeam.score > prevScoreRef.current.homeScore
                ? newData.homeTeam.name
                : newData.awayTeam.name
              : newData.awayTeam.score > prevScoreRef.current.awayScore
              ? newData.awayTeam.name
              : newData.homeTeam.name;

            const title = leonesScored
              ? "¡Carrera de Leones del Caracas!"
              : `Carrera de ${scoringTeamName}`;

            const scoringPlay = newData.plays?.find((p) => p.isScoringPlay);
            const playDesc = scoringPlay
              ? scoringPlay.description
              : "Anotación registrada en la pizarra.";
            const body = `${playDesc} — Marcador: ${newData.awayTeam.name} ${newData.awayTeam.score} - ${newData.homeTeam.name} ${newData.homeTeam.score} (${newData.linescore.currentInningOrdinal} ${newData.linescore.inningHalf === "Top" ? "Alta" : "Baja"}).`;

            if (
              typeof window !== "undefined" &&
              "Notification" in window &&
              Notification.permission === "granted"
            ) {
              if ("serviceWorker" in navigator) {
                navigator.serviceWorker.ready
                  .then((reg) => {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (reg as any).showNotification(title, {
                      body,
                      icon: "/icon-512.png",
                      badge: "/favicon.ico",
                      vibrate: [300, 150, 300, 150, 500],
                      tag: `scoring-${pk}-${newData.homeTeam.score}-${newData.awayTeam.score}`,
                      data: { url: `/game-center?gamePk=${pk}` },
                    });
                  })
                  .catch(() => {});
              }
            }

            fetch("/api/push/broadcast-scoring", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                gamePk: pk,
                homeScore: newData.homeTeam.score,
                awayScore: newData.awayTeam.score,
                title,
                body,
              }),
            }).catch((err) =>
              console.warn("Error despachando push de carrera:", err)
            );
          }

          prevScoreRef.current = {
            gamePk: pk,
            homeScore: newData.homeTeam.score,
            awayScore: newData.awayTeam.score,
          };

          setGameData(newData);
          setSelectedGamePk(pk);
        }
      }
    } catch (err) {
      console.error("Error al refrescar Game Center:", err);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (gameData.status !== "Live" && gameData.status !== "Preview") return;

    const intervalMs = gameData.status === "Live" ? 15000 : 30000;
    const intervalId = setInterval(() => {
      fetchGame(selectedGamePk);
    }, intervalMs);

    return () => clearInterval(intervalId);
  }, [gameData.status, selectedGamePk, fetchGame]);

  const handleSelectGame = (newPk: number) => {
    fetchGame(newPk);
  };

  const handleManualRefresh = () => {
    fetchGame(selectedGamePk);
  };

  const isGameLive = gameData.status === "Live";

  const tabs: ReadonlyArray<{
    id: GameCenterTab;
    label: string;
    icon: typeof LayoutGrid;
  }> = [
    { id: "gamecast", label: "GameCast (Segunda pantalla)", icon: LayoutGrid },
    { id: "boxscore", label: "Alineaciones y Boxscore", icon: Users },
    { id: "scorecard", label: "Hoja de anotación", icon: ClipboardList },
    { id: "stadium", label: "Estadio y transmisiones", icon: Radio },
  ];

  return (
    <div className="space-y-6">
      {/* Hero del partido y selector */}
      <GameHeroMatchup
        homeTeam={gameData.homeTeam}
        awayTeam={gameData.awayTeam}
        status={gameData.status}
        statusLabel={gameData.statusLabel}
        detailedState={gameData.detailedState}
        date={gameData.date}
        time={gameData.time}
        venue={gameData.venue}
        availableGames={gameData.availableGames}
        selectedGamePk={selectedGamePk}
        onSelectGame={handleSelectGame}
        onRefresh={handleManualRefresh}
        isRefreshing={isRefreshing}
      />

      {/* Franja de alertas Push de carreras */}
      {pushSupported && (
        <div className="rounded-md p-3.5 bg-[#0D152B] border border-[#1D2B4E] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="w-9 h-9 rounded-md bg-[#121D3A] border border-[#1D2B4E] flex items-center justify-center shrink-0 text-[#FDB827]">
              {pushPermission === "granted" ? (
                <BellRing className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
              ) : (
                <Bell className="w-4 h-4" aria-hidden="true" />
              )}
            </div>
            <div className="space-y-0.5">
              <h4 className="text-[13px] font-bold text-[#F4F7FC] flex items-center gap-2">
                <span>Alertas Push de carreras en vivo</span>
                {pushPermission === "granted" && (
                  <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/15 text-[#34D399] border border-emerald-500/30">
                    Activas
                  </span>
                )}
              </h4>
              <p className="text-xs text-[#9BAAD0]">
                {pushPermission === "granted"
                  ? "Tu dispositivo vibrará y te avisará inmediatamente en cada carrera de este partido."
                  : "Activa las alertas para recibir aviso cada vez que Leones anote una carrera."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {pushPermission !== "granted" ? (
              <button
                type="button"
                onClick={handleEnableNotifications}
                disabled={isSubscribing}
                className="w-full sm:w-auto px-4 py-2 rounded-md bg-[#FDB827] text-[#070B19] font-bold text-xs hover:bg-[#E5A31A] transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubscribing ? (
                  <span>Conectando...</span>
                ) : (
                  <>
                    <BellRing className="w-4 h-4" aria-hidden="true" />
                    <span>Activar alertas de carreras</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEnableNotifications}
                disabled={isSubscribing}
                className="px-3 py-1.5 rounded-md bg-[#121D3A] hover:bg-[#1D2B4E] border border-[#2A3D6B] text-[#F4F7FC] font-medium text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Enviar notificación de prueba al teléfono"
              >
                {notificationSuccess ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
                    <span className="text-[#34D399] font-bold">
                      Alerta enviada
                    </span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#FDB827]" aria-hidden="true" />
                    <span>Probar alerta</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Barra de pestañas */}
      <div
        role="tablist"
        aria-label="Vistas del Game Center"
        className="flex flex-nowrap items-center gap-1 border-b border-[#1D2B4E] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className="relative flex-none flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-semibold text-[#9BAAD0] hover:text-[#F4F7FC] aria-selected:text-[#FDB827] transition-colors whitespace-nowrap cursor-pointer after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-transparent aria-selected:after:border-[#FDB827]"
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Contenido de las pestañas */}
      {activeTab === "gamecast" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InteractiveDiamond
                bases={gameData.bases}
                batter={gameData.batter}
                pitcher={gameData.pitcher}
              />
              <div className="flex flex-col justify-between gap-4">
                <LiveCount
                  count={gameData.count}
                  inning={gameData.currentInning}
                  inningHalf={gameData.inningHalf}
                  isTopInning={gameData.isTopInning}
                  status={gameData.status}
                />
                <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E] text-xs space-y-2">
                  <div className="flex items-center justify-between pb-2 border-b border-[#1D2B4E]">
                    <span className="font-semibold text-[#7F91BD]">
                      Estatus oficial
                    </span>
                    <span className="text-[#FDB827] font-bold">
                      {gameData.detailedState}
                    </span>
                  </div>
                  <p className="text-[#9BAAD0] leading-relaxed">
                    {gameData.status === "Live"
                      ? "Juego en desarrollo. Las bases y conteo se actualizan en tiempo real conforme a la telemetría oficial de MLB Winter Leagues."
                      : gameData.status === "Preview"
                      ? "Encuentro programado. Las alineaciones oficiales se actualizan automáticamente previo al inicio del juego."
                      : "Encuentro concluido. Puede consultar el boxscore completo, jugada a jugada o elegir otro partido de la temporada en el selector superior."}
                  </p>
                </div>
              </div>
            </div>

            <LinescoreTable
              linescore={gameData.linescore}
              homeTeam={gameData.homeTeam}
              awayTeam={gameData.awayTeam}
            />

            <GameWinProbabilityCard
              data={gameData.winProbability}
              homeTeamName={gameData.homeTeam.name}
              awayTeamName={gameData.awayTeam.name}
              status={gameData.status}
            />

            <CurrentMatchupCard
              batter={gameData.batter}
              pitcher={gameData.pitcher}
              season={gameData.season}
            />
          </div>

          <div className="lg:col-span-5">
            <PlayByPlayFeed plays={gameData.plays} />
          </div>
        </div>
      )}

      {activeTab === "boxscore" && (
        <BoxscoreLineupsTab
          gamePk={gameData.gamePk}
          homeTeam={gameData.homeTeam}
          awayTeam={gameData.awayTeam}
          awayBatters={gameData.boxscore.awayBatters}
          homeBatters={gameData.boxscore.homeBatters}
          awayPitchers={gameData.boxscore.awayPitchers}
          homePitchers={gameData.boxscore.homePitchers}
        />
      )}

      {activeTab === "scorecard" && (
        <ScorecardTab
          scorecard={gameData.scorecard}
          homeTeam={gameData.homeTeam}
          awayTeam={gameData.awayTeam}
          isLive={isGameLive}
          battingTeam={
            isGameLive
              ? gameData.linescore.isTopInning
                ? "away"
                : "home"
              : undefined
          }
        />
      )}

      {activeTab === "stadium" && (
        <StadiumBroadcastTab
          venue={gameData.venue}
          venueCity={gameData.venueCity}
        />
      )}
    </div>
  );
}
