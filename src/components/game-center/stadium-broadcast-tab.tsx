"use client";

import { useRadio } from "@/context/radio-context";
import { Radio, Tv, MapPin, Wind, Play, Pause } from "lucide-react";

interface StadiumBroadcastTabProps {
  venue: string;
  venueCity: string;
}

export function StadiumBroadcastTab({
  venue,
  venueCity,
}: StadiumBroadcastTabProps) {
  const { isPlaying, togglePlay, currentStation } = useRadio();

  const isMonumental = venue.toLowerCase().includes("monumental");
  const isUniversitario = venue.toLowerCase().includes("universitario");

  const stadiumCapacity = isMonumental
    ? "40,000 espectadores (Mayor aforo de Latinoamérica)"
    : isUniversitario
    ? "20,723 espectadores"
    : "15,000+ espectadores";

  const fieldDimensions = isMonumental
    ? "LF: 338 ft · CF: 407 ft · RF: 338 ft"
    : isUniversitario
    ? "LF: 347 ft · CF: 385 ft · RF: 347 ft"
    : "LF: 330 ft · CF: 400 ft · RF: 330 ft";

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {/* Columna 1: Estadio y Sede */}
      <div className="p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#1D2B4E]">
            <MapPin className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
              Sede del encuentro
            </h3>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-[#FDB827]">
                Parque oficial
              </p>
              <h4 className="font-display text-xl font-bold text-[#F4F7FC] mt-0.5">
                {venue}
              </h4>
              <p className="text-[13px] text-[#9BAAD0] mt-0.5">
                {venueCity}, Venezuela
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-md bg-[#070B19] border border-[#1D2B4E]">
                <span className="text-xs font-semibold text-[#7F91BD] block">
                  Capacidad
                </span>
                <span className="text-[13px] font-semibold text-[#F4F7FC] mt-1 block tabular-data">
                  {stadiumCapacity}
                </span>
              </div>

              <div className="p-3 rounded-md bg-[#070B19] border border-[#1D2B4E]">
                <span className="text-xs font-semibold text-[#7F91BD] block">
                  Dimensiones
                </span>
                <span className="text-[13px] font-semibold text-[#F4F7FC] mt-1 block tabular-data">
                  {fieldDimensions}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-md bg-[#070B19] border border-[#1D2B4E] flex items-center gap-3 text-[13px] text-[#9BAAD0]">
              <Wind className="w-4 h-4 text-[#5A98D4] shrink-0" aria-hidden="true" />
              <span>
                Superficie de juego reglamentaria con estándares certificados por
                Major League Baseball.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Columna 2: Transmisión (TV y Circuito Radial) */}
      <div className="p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#1D2B4E]">
            <Radio className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
              Transmisión en vivo
            </h3>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-md bg-[#101C38] border border-[#1D2B4E] border-l-[3px] border-l-[#FDB827]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#FDB827]">
                  Circuito Radial Oficial
                </span>
                <span className="flex h-2 w-2 relative" aria-hidden="true">
                  {isPlaying && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      isPlaying ? "bg-[#22C55E]" : "bg-[#7F91BD]"
                    }`}
                  />
                </span>
              </div>

              <h4 className="text-sm sm:text-base font-bold text-[#F4F7FC] tabular-data">
                {currentStation.name} · {currentStation.frequency}
              </h4>
              <p className="text-[13px] text-[#9BAAD0] mt-0.5">
                Voz oficial de los Leones del Caracas para toda Venezuela y el
                mundo.
              </p>

              <button
                type="button"
                onClick={togglePlay}
                className={`mt-3 w-full py-2.5 px-4 rounded-md font-bold text-[13px] flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  isPlaying
                    ? "bg-rose-500/15 text-[#F87171] border border-rose-500/40 hover:bg-rose-500/25"
                    : "bg-[#FDB827] text-[#070B19] hover:bg-[#E5A31A]"
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Pausar Circuito Radial</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Sintonizar en vivo ({currentStation.frequency})</span>
                  </>
                )}
              </button>
            </div>

            <div className="pt-1">
              <span className="text-xs font-semibold text-[#7F91BD] block mb-2">
                Señal de televisión y streaming
              </span>
              <div className="grid grid-cols-2 gap-2 text-[13px]">
                {["ByM Sport", "BeisbolPlay", "1Baseball", "Televen / IVC"].map(
                  (channel) => (
                    <div
                      key={channel}
                      className="p-2.5 rounded-md bg-[#070B19] border border-[#1D2B4E] flex items-center gap-2"
                    >
                      <Tv
                        className="w-3.5 h-3.5 text-[#7F91BD] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-[#F4F7FC]">
                        {channel}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
