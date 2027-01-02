"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Radio,
  ChevronUp,
  ChevronDown,
  ExternalLink,
  RotateCw,
} from "lucide-react";
import { useRadio } from "@/context/radio-context";
import { RADIO_STATIONS, Station } from "./radio-stations";
import { RadioWave } from "./radio-wave";
import { cn } from "@/lib/utils";

export function RadioPlayer() {
  const {
    currentStation,
    setStation,
    isPlaying,
    setIsPlaying,
    togglePlay,
    status,
    setStatus,
    volume,
    setVolume,
    isMuted,
    toggleMute,
    isExpanded,
    setIsExpanded,
  } = useRadio();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stalledTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptsRef = useRef<number>(0);
  const hasErrorRef = useRef<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const MAX_RECONNECT_ATTEMPTS = 3;
  const RECONNECT_DELAY_MS = 3000;
  const STALLED_TIMEOUT_MS = 8000;

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (stalledTimerRef.current) {
      clearTimeout(stalledTimerRef.current);
      stalledTimerRef.current = null;
    }
  }, []);

  const scheduleReconnect = useCallback(
    (reason: string) => {
      if (!isPlaying) return;
      clearTimers();

      if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
        hasErrorRef.current = true;
        setStatus("error");
        setErrorMessage("Transmisión no disponible temporalmente");
        setIsPlaying(false);
        return;
      }

      reconnectAttemptsRef.current += 1;
      console.warn(
        `Reintentando conexión radial (${reconnectAttemptsRef.current}/${MAX_RECONNECT_ATTEMPTS}) por ${reason}:`,
        currentStation.name
      );
      setStatus("buffering");
      setErrorMessage(null);

      reconnectTimerRef.current = setTimeout(() => {
        reconnectTimerRef.current = null;
        setReloadNonce((n) => n + 1);
      }, RECONNECT_DELAY_MS);
    },
    [isPlaying, clearTimers, currentStation.name, setStatus, setIsPlaying]
  );

  // Sincronizar volumen con el elemento audio nativo
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  // Reiniciar intentos al cambiar de estación
  useEffect(() => {
    reconnectAttemptsRef.current = 0;
    hasErrorRef.current = false;
  }, [currentStation.id]);

  // Manejar el ciclo de vida del stream de audio
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let cancelled = false;
    clearTimers();

    if (isPlaying) {
      hasErrorRef.current = false;
      setStatus("buffering");

      // Agregar timestamp para evitar caché stale en Icecast
      const separator = currentStation.streamUrl.includes("?") ? "&" : "?";
      audio.src = `${currentStation.streamUrl}${separator}t=${Date.now()}`;

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (cancelled) return;
            reconnectAttemptsRef.current = 0;
            setErrorMessage(null);
            setStatus("playing");
          })
          .catch((err) => {
            if (cancelled || err?.name === "AbortError") return;
            console.warn("Reproducción diferida o error de audio:", err);
            if (err?.name === "NotAllowedError") {
              setStatus("idle");
              setIsPlaying(false);
              return;
            }
            scheduleReconnect("play-error");
          });
      }
    } else {
      reconnectAttemptsRef.current = 0;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      if (!hasErrorRef.current) {
        setStatus("idle");
      }
    }

    return () => {
      cancelled = true;
      clearTimers();
    };
  }, [
    isPlaying,
    currentStation,
    reloadNonce,
    setIsPlaying,
    setStatus,
    clearTimers,
    scheduleReconnect,
  ]);

  const handlePlaying = useCallback(() => {
    if (!isPlaying) return;
    clearTimers();
    reconnectAttemptsRef.current = 0;
    hasErrorRef.current = false;
    setStatus("playing");
    setErrorMessage(null);
  }, [isPlaying, clearTimers, setStatus]);

  const handleCanPlay = useCallback(() => {
    if (!isPlaying) return;
    clearTimers();
    reconnectAttemptsRef.current = 0;
    setStatus("playing");
    setErrorMessage(null);
  }, [isPlaying, clearTimers, setStatus]);

  const handleWaiting = useCallback(() => {
    if (!isPlaying) return;
    setStatus("buffering");
    if (!stalledTimerRef.current) {
      stalledTimerRef.current = setTimeout(() => {
        stalledTimerRef.current = null;
        scheduleReconnect("waiting-timeout");
      }, STALLED_TIMEOUT_MS);
    }
  }, [isPlaying, setStatus, scheduleReconnect]);

  const handleStalled = useCallback(() => {
    if (!isPlaying) return;
    setStatus("buffering");
    if (!stalledTimerRef.current) {
      stalledTimerRef.current = setTimeout(() => {
        stalledTimerRef.current = null;
        scheduleReconnect("stalled");
      }, STALLED_TIMEOUT_MS);
    }
  }, [isPlaying, setStatus, scheduleReconnect]);

  const handleEnded = useCallback(() => {
    if (!isPlaying) return;
    scheduleReconnect("ended");
  }, [isPlaying, scheduleReconnect]);

  const handleError = useCallback(() => {
    if (!isPlaying) return;
    scheduleReconnect("error");
  }, [isPlaying, scheduleReconnect]);

  const handleStationChange = (station: Station) => {
    if (station.id === currentStation.id) return;
    reconnectAttemptsRef.current = 0;
    hasErrorRef.current = false;
    setErrorMessage(null);
    setStation(station);
    if (isPlaying) {
      setStatus("buffering");
    }
  };

  const handleRetry = () => {
    clearTimers();
    reconnectAttemptsRef.current = 0;
    hasErrorRef.current = false;
    setErrorMessage(null);
    if (isPlaying) {
      setReloadNonce((n) => n + 1);
    } else {
      setIsPlaying(true);
    }
  };

  const handleClose = () => {
    setErrorMessage(null);
    setIsExpanded(false);
  };

  const isLiveOrBuffering = isPlaying || status === "buffering";

  return (
    <>
      {/* Elemento de Audio Nativo Persistente (siempre montado para no cortar reproducción) */}
      <audio
        ref={audioRef}
        preload="none"
        crossOrigin="anonymous"
        onPlaying={handlePlaying}
        onCanPlay={handleCanPlay}
        onWaiting={handleWaiting}
        onStalled={handleStalled}
        onEnded={handleEnded}
        onError={handleError}
        className="hidden"
      />

      {/* Bubble flotante siempre visible en esquina inferior izquierda */}
      <div
        className={cn(
          "fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 left-4 lg:left-6 pointer-events-auto",
          isExpanded ? "z-50 w-[calc(100vw-2rem)] sm:w-[360px]" : "z-40"
        )}
      >
        {!isExpanded ? (
          isLiveOrBuffering ? (
            <div className="h-11 px-2.5 sm:px-3 rounded-full bg-[#11192E] border border-[#FDB827]/70 shadow-lg inline-flex items-center gap-2 max-w-[calc(100vw-6rem)]">
              <button
                type="button"
                onClick={() => setIsExpanded(true)}
                aria-label="Expandir reproductor radial en vivo"
                title="Expandir opciones de radio"
                className="inline-flex items-center gap-2 min-w-0 cursor-pointer text-[#F4F7FC] hover:text-[#FDB827] transition-colors"
              >
                <span className="relative inline-flex items-center justify-center shrink-0">
                  <Radio
                    className={cn("w-4 h-4 text-[#FDB827]", isPlaying && "animate-pulse")}
                    aria-hidden="true"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#11192E]"
                  />
                </span>
                <span className="sm:hidden text-xs font-semibold whitespace-nowrap">
                  {status === "buffering" ? "Cargando" : "En vivo"}
                </span>
                <span className="hidden sm:inline text-xs font-semibold truncate max-w-[160px]">
                  {currentStation.name}
                </span>
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Pausar radio" : "Reproducir radio"}
                title={isPlaying ? "Pausar" : "Escuchar en vivo"}
                className="w-7 h-7 rounded-full bg-[#FDB827] text-[#080D1A] hover:bg-[#E5A31A] inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                {status === "buffering" ? (
                  <RotateCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded(true)}
                aria-label="Abrir opciones de radio"
                title="Abrir opciones"
                className="p-1 rounded-full text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#17223B] transition-colors cursor-pointer shrink-0"
              >
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              aria-label="Abrir circuito radial de Leones"
              aria-expanded={false}
              title="Circuito Radial Leones"
              className="h-11 px-3 sm:px-3.5 rounded-full bg-[#11192E] border border-[#FDB827]/50 hover:border-[#FDB827] text-[#F4F7FC] shadow-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span className="relative inline-flex items-center justify-center shrink-0">
                <Radio className="w-5 h-5 text-[#FDB827]" aria-hidden="true" />
                {errorMessage && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#11192E]"
                  />
                )}
              </span>
              <span className="sm:hidden text-xs font-semibold whitespace-nowrap">
                Radio
              </span>
              <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
                Radio Leones
              </span>
            </button>
          )
        ) : (
          <>
            {/* Panel Expandido */}
            <div className="mb-3 p-4 rounded-xl bg-[#11192E] border border-white/[0.12] shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#080D1A] border border-white/[0.12] flex items-center justify-center text-[#FDB827]">
                    <Radio
                      className={cn("w-4 h-4", isPlaying && "animate-pulse")}
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-[#F4F7FC]">
                        Circuito Radial Oficial
                      </span>
                      <span className="inline-flex items-center px-1.5 py-0.5 text-[11px] font-semibold rounded bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/35">
                        LEONES
                      </span>
                    </div>
                    <p className="text-xs text-[#9BAAD0]">
                      Transmisión en vivo · Unión Radio
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  className="p-1.5 rounded-lg text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#17223B] transition-colors cursor-pointer"
                  aria-label="Minimizar reproductor radial"
                  title="Minimizar"
                >
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Selector de Emisoras */}
              <div className="my-3 space-y-1.5">
                <span className="text-xs font-semibold text-[#9BAAD0]">
                  Selecciona la señal:
                </span>
                <div className="grid grid-cols-1 gap-1.5">
                  {RADIO_STATIONS.map((station) => {
                    const isSelected = station.id === currentStation.id;
                    return (
                      <button
                        key={station.id}
                        type="button"
                        onClick={() => handleStationChange(station)}
                        className={cn(
                          "flex items-center justify-between p-2.5 rounded-lg text-left transition-colors border text-xs cursor-pointer",
                          isSelected
                            ? "bg-[#17223B] border-[#FDB827]/60 text-[#F4F7FC]"
                            : "bg-[#080D1A] border-white/[0.07] text-[#9BAAD0] hover:bg-[#17223B] hover:text-[#F4F7FC]"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={cn(
                              "w-2 h-2 rounded-full shrink-0",
                              isSelected
                                ? isPlaying
                                  ? "bg-[#FDB827] animate-pulse"
                                  : "bg-[#FDB827]"
                                : "bg-[#7F91BD]"
                            )}
                          />
                          <div className="truncate">
                            <div className="font-semibold text-xs flex items-center gap-1.5">
                              <span>{station.name}</span>
                              {station.badge && (
                                <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/30 font-semibold">
                                  {station.badge}
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-[#9BAAD0] tabular-data">
                              {station.frequency}
                            </span>
                          </div>
                        </div>

                        {isSelected && isPlaying && (
                          <RadioWave isPlaying={status === "playing"} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Control de Volumen y Estado */}
              <div className="pt-2 border-t border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={cn(
                        "w-2 h-2 rounded-full",
                        status === "playing"
                          ? "bg-emerald-400"
                          : status === "buffering"
                          ? "bg-amber-400 animate-pulse"
                          : status === "error"
                          ? "bg-rose-500"
                          : "bg-[#7F91BD]"
                      )}
                    />
                    <span className="text-xs text-[#9BAAD0]">
                      {status === "playing"
                        ? "En el aire (audio en vivo)"
                        : status === "buffering"
                        ? "Sintonizando señal..."
                        : status === "error"
                        ? "Error de conexión"
                        : "Listo para escuchar"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleMute}
                      className="p-1 rounded text-[#9BAAD0] hover:text-[#F4F7FC] transition-colors cursor-pointer"
                      aria-label={isMuted ? "Activar sonido" : "Silenciar"}
                      title={isMuted ? "Activar sonido" : "Silenciar"}
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="w-4 h-4 text-rose-400" aria-hidden="true" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-[#9BAAD0]" aria-hidden="true" />
                      )}
                    </button>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={isMuted ? 0 : volume}
                      onChange={(e) => setVolume(parseFloat(e.target.value))}
                      className="w-20 h-1.5 bg-[#1D2B4E] rounded-md appearance-none cursor-pointer accent-[#FDB827]"
                      aria-label="Volumen del reproductor"
                    />
                  </div>
                </div>

                {status === "error" && errorMessage && (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-rose-950/40 border border-rose-500/30 text-xs text-rose-300">
                    <span>{errorMessage}</span>
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="flex items-center gap-1 font-semibold text-[#FDB827] hover:underline cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3" aria-hidden="true" /> Reintentar
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 text-xs text-[#9BAAD0]">
                  <span>Audio provisto por Unión Radio</span>
                  <a
                    href={currentStation.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-[#FDB827] hover:underline"
                  >
                    <span>MundoUR.com</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

          {/* Barra Compacta Flotante (Mini-Player) */}
          <div
            className={cn(
              "flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#11192E] border shadow-lg transition-colors",
              isPlaying
                ? "border-[#FDB827]/60"
                : "border-white/[0.12] hover:border-white/[0.2]"
            )}
          >
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="flex items-center gap-2.5 text-left min-w-0 flex-1 mr-2 group cursor-pointer"
              aria-label="Abrir opciones de radio"
              title="Abrir opciones de radio"
            >
              <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-[#080D1A] border border-white/[0.12] text-[#FDB827] shrink-0 group-hover:border-[#FDB827]/60">
                <Radio className="w-4 h-4" aria-hidden="true" />
                {isPlaying && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#11192E]" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#F4F7FC] truncate group-hover:text-[#FDB827] transition-colors">
                    {currentStation.name}
                  </span>
                  {isPlaying && (
                    <span className="inline-flex items-center px-1.5 py-0.5 text-[11px] font-semibold rounded bg-rose-500/20 text-rose-300 border border-rose-500/35 shrink-0">
                      En vivo
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#9BAAD0]">
                  <span className="truncate">Circuito Radial Leones</span>
                  {isPlaying && (
                    <span className="hidden sm:inline-block text-[#FDB827] tabular-data">
                      · {currentStation.frequency}
                    </span>
                  )}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {isPlaying && (
                <RadioWave
                  isPlaying={status === "playing"}
                  className="hidden sm:flex mr-1"
                />
              )}

              <button
                type="button"
                onClick={togglePlay}
                className={cn(
                  "w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer",
                  isPlaying
                    ? "bg-[#FDB827] text-[#080D1A] hover:bg-[#E5A31A]"
                    : "bg-[#17223B] border border-white/[0.12] text-[#F4F7FC] hover:text-[#FDB827]"
                )}
                aria-label={isPlaying ? "Pausar radio" : "Reproducir radio"}
                title={isPlaying ? "Pausar" : "Escuchar en vivo"}
              >
                {status === "buffering" ? (
                  <RotateCw className="w-4 h-4 animate-spin text-[#080D1A]" aria-hidden="true" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 rounded-lg text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#17223B] transition-colors cursor-pointer"
                aria-label="Minimizar opciones de radio"
                title="Minimizar"
              >
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          </>
        )}
      </div>
    </>
  );
}
