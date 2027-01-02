"use client";

import { useEffect, useState } from "react";
import { Download, Share2, X, Loader2 } from "lucide-react";
import {
  renderQuinielaCardCanvas,
  type QuinielaCardRenderInput,
} from "@/lib/quiniela-card-canvas";

interface QuinielaExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  input: QuinielaCardRenderInput;
}

export function QuinielaExportModal({
  isOpen,
  onClose,
  input,
}: QuinielaExportModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [renderedKey, setRenderedKey] = useState<string | null>(null);
  const currentKey = isOpen ? `${input.mode}:${input.gameDate}:${JSON.stringify(input.selectedWinners)}:${input.selectedRetoTotal}:${input.selectedRetoHr}` : null;
  const isRendering = Boolean(isOpen && currentKey !== renderedKey);

  useEffect(() => {
    if (!isOpen || !currentKey) return;
    let active = true;

    renderQuinielaCardCanvas(input)
      .then((canvas) => {
        if (!active) return;
        setError(null);
        setPreviewUrl(canvas.toDataURL("image/png"));
        setRenderedKey(currentKey);
      })
      .catch(() => {
        if (!active) return;
        setError("No se pudo generar la tarjeta compartible.");
        setRenderedKey(currentKey);
      });

    return () => {
      active = false;
    };
  }, [isOpen, currentKey, input]);

  if (!isOpen) return null;

  const fileName = `quiniela-caraquista-${input.gameDate}.png`;

  const handleDownload = () => {
    if (!previewUrl) return;
    const a = document.createElement("a");
    a.href = previewUrl;
    a.download = fileName;
    a.click();
  };

  const handleShare = async () => {
    if (!previewUrl) return;
    try {
      const blob = await (await fetch(previewUrl)).blob();
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "La Quiniela Caraquista — RepubliCaraquistApp",
          text: "Mis pronósticos de la jornada LVBP en republicaraquistapp.com/quiniela",
          files: [file],
        });
        return;
      }
      handleDownload();
    } catch {
      handleDownload();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Compartir tarjeta de la Quiniela"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-amber-500/30 bg-[#0A1222] p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white">
              Tarjeta Compartible HD
            </h3>
            <p className="text-xs text-slate-400">
              Lista para X, Instagram Stories y WhatsApp
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#060B16]">
          {isRendering && (
            <div className="flex flex-col items-center gap-2 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
              <span className="text-xs">Generando imagen HD...</span>
            </div>
          )}
          {!isRendering && error && (
            <p className="px-4 text-center text-sm text-red-400">{error}</p>
          )}
          {!isRendering && !error && previewUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Vista previa de tarjeta de La Quiniela Caraquista"
              className="h-full w-full object-contain"
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!previewUrl}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Descargar PNG
          </button>
          <button
            type="button"
            onClick={handleShare}
            disabled={!previewUrl}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            <Share2 className="h-4 w-4" />
            Compartir
          </button>
        </div>
      </div>
    </div>
  );
}
