"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Download, Loader2, X } from "lucide-react";
import {
  HOT_STREAK_CARD_SIZE,
  downloadHotStreakCardPng,
  renderHotStreakCard,
} from "@/lib/hot-streak-card-canvas";
import type {
  HotStreakComputedView,
  HotStreakDataset,
  HotStreakMetricId,
  HotStreakMode,
} from "@/types/hot-streak";

export interface HotStreakExportModalProps {
  open: boolean;
  onClose: () => void;
  dataset: HotStreakDataset;
  computed: HotStreakComputedView;
  mode: HotStreakMode;
  metricId: HotStreakMetricId;
  spanLabel: string;
  rollingWindow: 5 | 7 | 10;
}

export function HotStreakExportModal({
  open,
  onClose,
  dataset,
  computed,
  mode,
  metricId,
  spanLabel,
  rollingWindow,
}: HotStreakExportModalProps) {
  const titleId = useId();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    setRendering(true);
    setError(null);

    renderHotStreakCard(canvas, {
      dataset,
      computed,
      mode,
      metricId,
      spanLabel,
      rollingWindow,
    })
      .then(() => {
        if (!cancelled) {
          setRendering(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRendering(false);
          setError("No se pudo generar la imagen. Intenta nuevamente.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, dataset, computed, mode, metricId, spanLabel, rollingWindow]);

  if (!open) return null;

  const teamSlug = (dataset.teamAbbr || "equipo").toLowerCase().replace(/[^a-z0-9_-]/g, "");
  const filename = `termometro-rachas-${teamSlug}-${dataset.season}-${mode}.png`;

  const handleDownload = () => {
    if (!canvasRef.current || rendering || error) return;
    downloadHotStreakCardPng(canvasRef.current, filename);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070B19]/85 p-4"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-[640px] rounded-xl border border-[#1D2B4E] bg-[#0D152B] text-[#F4F7FC]"
      >
        <div className="flex items-center justify-between border-b border-[#1D2B4E] px-5 py-4">
          <div>
            <h2 id={titleId} className="text-base font-bold tracking-tight text-[#F4F7FC]">
              Exportar Infografía HD
            </h2>
            <p className="mt-0.5 text-xs text-[#9BAAD0]">
              Formato 1:1 (2400×2400 px) listo para compartir
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de exportación"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#1D2B4E] bg-[#121D3A] text-[#B8C5E2] transition-colors hover:border-[#FDB827] hover:text-[#F4F7FC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center justify-center px-5 py-5">
          <div className="relative w-full max-w-[560px] overflow-hidden rounded-lg border border-[#1D2B4E] bg-[#070B19]">
            <canvas
              ref={canvasRef}
              width={HOT_STREAK_CARD_SIZE}
              height={HOT_STREAK_CARD_SIZE}
              className="block aspect-square w-full"
            />

            {rendering && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#070B19]/80">
                <Loader2 className="h-6 w-6 animate-spin text-[#FDB827]" />
                <span className="text-xs font-medium text-[#B8C5E2]">
                  Renderizando infografía 2400×2400…
                </span>
              </div>
            )}

            {error && !rendering && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#070B19]/90 px-6 text-center">
                <p className="text-sm font-medium text-[#F87171]">{error}</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1D2B4E] px-5 py-4">
          <span className="truncate font-mono text-xs text-[#9BAAD0]">{filename}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#1D2B4E] bg-[#121D3A] px-3.5 py-2 text-xs font-semibold text-[#B8C5E2] transition-colors hover:border-[#354B7D] hover:text-[#F4F7FC]"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={rendering || Boolean(error)}
              className="inline-flex items-center gap-2 rounded-md bg-[#FDB827] px-4 py-2 text-xs font-extrabold text-[#070B19] transition-colors hover:bg-[#FCC956] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Descargar PNG 2400×2400
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
