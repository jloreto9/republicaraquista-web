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
  Sparkles,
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sincronizar volumen con el elemento audio nativo
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  // Manejar el ciclo de vida del stream de audio
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      setStatus("buffering");
      setErrorMessage(null);

      // Agregar timestamp para evitar caché stale en Icecast
      const separator = currentStation.streamUrl.includes("?") ? "&" : "?";
      audio.src = `${currentStation.streamUrl}${separator}t=${Date.now()}`;
      audio.load();

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setStatus("playing");
          })
          .catch((err) => {
            console.warn("Reproducción diferida o error de audio:", err);
            // Si el navegador bloquea autoplay, pausar estado
            setStatus("idle");
            setIsPlaying(false);
          });
      }
    } else {
      audio.pause();
      audio.src = "";
      setStatus("idle");
    }
  }, [isPlaying, currentStation, setIsPlaying, setStatus]);

  const handleCanPlay = useCallback(() => {
    if (isPlaying) {
      setStatus("playing");
      setErrorMessage(null);
    }
  }, [isPlaying, setStatus]);

  const handleWaiting = useCallback(() => {
    if (isPlaying) {
      setStatus("buffering");
    }
  }, [isPlaying, setStatus]);

  const handleError = useCallback(() => {
    if (isPlaying) {
      console.warn("Fallo en el stream de audio:", currentStation.name);
      setStatus("error");
      setErrorMessage("Transmisión no disponible temporalmente");
      setIsPlaying(false);
    }
  }, [isPlaying, currentStation.name, setStatus, setIsPlaying]);

  const handleStationChange = (station: Station) => {
    if (station.id === currentStation.id) return;
    setStation(station);
    if (isPlaying) {
      // Al cambiar de estación manteniéndose activo, forzar recarga inmediata
      setStatus("buffering");
    }
  };

  const handleRetry = () => {
    setErrorMessage(null);
    setIsPlaying(true);
  };

  return (
    <>
      {/* ── Elemento de Audio Nativo Persistente (Oculto) ── */}
      <audio
        ref={audioRef}
        preload="none"
        onCanPlay={handleCanPlay}
        onWaiting={handleWaiting}
        onError={handleError}
        className="hidden"
      />

      {/* ── CONTENEDOR FLOTANTE GLOBAL ── */}
      <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 left-4 right-4 lg:left-auto lg:right-6 z-40 max-w-md ml-auto pointer-events-auto">
        {/* ── MODAL / TARJETA EXPANDIDA ── */}
        {isExpanded && (
          <div className="mb-3 p-4 rounded-md bg-[#0D152B] border border-[#2A3D6B]">
            {/* Cabecera del Panel */}
            <div className="flex items-center justify-between pb-3 border-b border-[#1D2B4E]">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-md bg-[#121D3A] border border-[#2A3D6B] flex items-center justify-center text-[#FDB827]">
                  <Radio className={cn("w-4 h-4", isPlaying && "animate-pulse")} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-sm font-bold text-[#F4F7FC] tracking-wide">
                      Circuito Radial Oficial
                    </span>
                    <span className="inline-flex items-center px-1.5 py-0.2 text-[10px] font-bold rounded bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/35">
                      LEONES
                    </span>
                  </div>
                  <p className="text-xs text-[#9BAAD0]">
                    Transmisión en vivo · Unión Radio
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsExpanded(false)}
                className="p-1.5 rounded-md text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A] transition-colors cursor-pointer"
                aria-label="Minimizar reproductor radial"
                title="Minimizar"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {/* Selector de Emisoras */}
            <div className="my-3 space-y-1.5">
              <span className="text-xs font-semibold text-[#9BAAD0]">
                Selecciona la Señal:
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {RADIO_STATIONS.map((station) => {
                  const isSelected = station.id === currentStation.id;
                  return (
                    <button
                      key={station.id}
                      onClick={() => handleStationChange(station)}
                      className={cn(
                        "flex items-center justify-between p-2.5 rounded-md text-left transition-colors border text-xs cursor-pointer",
                        isSelected
                          ? "bg-[#121D3A] border-[#FDB827]/60 text-[#F4F7FC]"
                          : "bg-[#070B19] border-[#1D2B4E] text-[#9BAAD0] hover:bg-[#121D3A]/60 hover:text-[#F4F7FC]"
                      )}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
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
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/30 font-semibold">
                                {station.badge}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#9BAAD0] tabular-data">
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
            <div className="pt-2 border-t border-[#1D2B4E] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-xs">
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
                      ? "En el aire (Audio en Vivo)"
                      : status === "buffering"
                      ? "Sintonizando señal..."
                      : status === "error"
                      ? "Error de conexión"
                      : "Listo para escuchar"}
                  </span>
                </div>

                {/* Botón Silenciar / Desilenciar */}
                <div className="flex items-center space-x-2">
                  <button
                    onClick={toggleMute}
                    className="p-1 rounded text-[#9BAAD0] hover:text-[#F4F7FC] transition-colors cursor-pointer"
                    aria-label={isMuted ? "Activar sonido" : "Silenciar"}
                    title={isMuted ? "Activar sonido" : "Silenciar"}
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-[#9BAAD0]" />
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

              {/* Mensaje de Error / Reintento */}
              {errorMessage && (
                <div className="flex items-center justify-between p-2 rounded-md bg-rose-950/40 border border-rose-500/30 text-xs text-rose-300">
                  <span>{errorMessage}</span>
                  <button
                    onClick={handleRetry}
                    className="flex items-center gap-1 font-bold text-[#FDB827] hover:underline cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" /> Reintentar
                  </button>
                </div>
              )}

              {/* Pie con Enlace Oficial */}
              <div className="flex items-center justify-between pt-1 text-xs text-[#9BAAD0]">
                <span>Audio provisto por Unión Radio</span>
                <a
                  href={currentStation.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[#FDB827] hover:underline"
                >
                  <span>MundoUR.com</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* ── BARRA / PÍLDORA COMPACTA FLOTANTE (MINI-PLAYER) ── */}
        <div
          className={cn(
            "flex items-center justify-between px-3.5 py-2 rounded-md bg-[#0D152B] border transition-colors",
            isPlaying
              ? "border-[#FDB827]/70"
              : "border-[#1D2B4E] hover:border-[#2A3D6B]"
          )}
        >
          {/* Identidad y Estado de Emisora */}
          <button
            onClick={() => setIsExpanded((prev) => !prev)}
            className="flex items-center space-x-2.5 text-left min-w-0 flex-1 mr-2 group cursor-pointer"
            aria-label="Abrir opciones de radio"
            title="Abrir opciones de radio"
          >
            <div className="relative flex items-center justify-center w-8 h-8 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-[#FDB827] shrink-0 group-hover:border-[#FDB827]">
              <Radio className="w-4 h-4" />
              {isPlaying && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0D152B] animate-pulse" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[#F4F7FC] truncate group-hover:text-[#FDB827] transition-colors">
                  {currentStation.name}
                </span>
                {isPlaying && (
                  <span className="inline-flex items-center px-1.5 py-0.2 text-[10px] font-bold rounded bg-rose-500/20 text-rose-300 border border-rose-500/35 shrink-0">
                    EN VIVO
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#9BAAD0]">
                <span className="truncate">Circuito Radial Leones</span>
                {isPlaying && (
                  <span className="hidden sm:inline-block text-[#FDB827] tabular-data">
                    • 107.3 FM
                  </span>
                )}
              </div>
            </div>
          </button>

          {/* Controles Rápidos: Play/Pause y Expandir */}
          <div className="flex items-center space-x-2 shrink-0">
            {isPlaying && (
              <RadioWave
                isPlaying={status === "playing"}
                className="hidden sm:flex mr-1"
              />
            )}

            <button
              onClick={togglePlay}
              className={cn(
                "w-9 h-9 rounded-md flex items-center justify-center transition-colors cursor-pointer",
                isPlaying
                  ? "bg-[#FDB827] text-[#070B19] hover:bg-[#E5A31A]"
                  : "bg-[#121D3A] border border-[#2A3D6B] text-[#F4F7FC] hover:text-[#FDB827]"
              )}
              aria-label={isPlaying ? "Pausar radio" : "Reproducir radio"}
              title={isPlaying ? "Pausar" : "Escuchar en vivo"}
            >
              {status === "buffering" ? (
                <RotateCw className="w-4 h-4 animate-spin text-[#070B19]" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            <button
              onClick={() => setIsExpanded((prev) => !prev)}
              className="p-1.5 rounded-md text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A] transition-colors cursor-pointer"
              aria-label={
                isExpanded
                  ? "Minimizar opciones de radio"
                  : "Expandir opciones de radio"
              }
              title={isExpanded ? "Minimizar" : "Más opciones"}
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
