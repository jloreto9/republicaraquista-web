"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import type { GameProjection, TopPropHighlight } from "@/types/probabilidades";
import { generateProbabilidadesCardBlob } from "@/lib/probabilidades-card-canvas";
import { X, Download, Loader2, Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ExportCardModalProps {
  onClose: () => void;
  dateStr: string;
  projections: GameProjection[];
  topProps: TopPropHighlight[];
}

export function ExportCardModal({
  onClose,
  dateStr,
  projections,
  topProps,
}: ExportCardModalProps) {
  const [format, setFormat] = useState<"square" | "story">("square");
  const [mode, setMode] = useState<"jornada" | "top_props">(
    topProps.length > 0 ? "top_props" : "jornada"
  );
  const [preview, setPreview] = useState<{
    key: string;
    url: string | null;
  } | null>(null);

  const previewKey = `${format}:${mode}`;

  useEffect(() => {
    let active = true;
    let url: string | null = null;
    generateProbabilidadesCardBlob(dateStr, projections, format, mode, topProps)
      .then((blob) => {
        if (!active) return;
        url = blob ? URL.createObjectURL(blob) : null;
        setPreview({ key: previewKey, url });
      })
      .catch(() => {
        if (active) setPreview({ key: previewKey, url: null });
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [format, mode, dateStr, projections, topProps, previewKey]);

  const loading = preview?.key !== previewKey;
  const previewUrl = loading ? null : preview?.url;

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement("a");
    link.href = previewUrl;
    link.download = `republicaraquista_${mode}_${dateStr}_${format}.png`;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#040711]/85 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-md bg-[#0D152B] border border-[#2A3D6B] p-5 sm:p-6 text-[#F4F7FC] my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#1D2B4E]">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-[#FDB827]">
              <ImageIcon className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#F4F7FC]">
                Exportar tarjeta HD
              </h2>
              <p className="text-xs text-[#9BAAD0]">
                Gráfica lista para redes sociales (100% probabilidades, sin cuotas).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de exportación"
            className="p-1.5 rounded-md text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conmutadores: Modo y Formato */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <div className="p-1 rounded-md bg-[#070B19] border border-[#1D2B4E] flex gap-1">
            <button
              type="button"
              onClick={() => setMode("jornada")}
              className={cn(
                "px-3 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer",
                mode === "jornada"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              Jornada Completa
            </button>
            <button
              type="button"
              onClick={() => setMode("top_props")}
              className={cn(
                "px-3 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer",
                mode === "top_props"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              Top Props del Día
            </button>
          </div>

          <div className="p-1 rounded-md bg-[#070B19] border border-[#1D2B4E] flex gap-1">
            <button
              type="button"
              onClick={() => setFormat("square")}
              className={cn(
                "px-3 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer",
                format === "square"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              1:1 (Feed)
            </button>
            <button
              type="button"
              onClick={() => setFormat("story")}
              className={cn(
                "px-3 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer",
                format === "story"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              9:16 (Stories)
            </button>
          </div>
        </div>

        {/* Previsualización */}
        <div className="mt-4 relative min-h-[300px] max-h-[460px] flex items-center justify-center rounded-md bg-[#070B19] border border-[#1D2B4E] p-3 overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 text-[#9BAAD0] text-xs">
              <Loader2 className="w-8 h-8 animate-spin text-[#FDB827]" />
              <span>Renderizando tarjeta HD…</span>
            </div>
          ) : previewUrl ? (
            <Image
              unoptimized
              width={format === "story" ? 1080 : 2400}
              height={format === "story" ? 1920 : 2400}
              src={previewUrl}
              alt="Previsualización de Tarjeta de Probabilidades"
              className={cn(
                "h-auto w-auto max-h-[420px] max-w-full object-contain rounded-md border border-[#2A3D6B]",
                format === "story" ? "aspect-[9/16]" : "aspect-square"
              )}
            />
          ) : (
            <span className="text-xs text-[#9BAAD0]">No se pudo renderizar la tarjeta.</span>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-[#1D2B4E] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-[#9BAAD0] text-center sm:text-left">
            Sellado: <strong className="text-[#F4F7FC]">@republicaraquista • Jorge Leonardo Loreto</strong>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md font-bold bg-[#121D3A] border border-[#1D2B4E] hover:border-[#2A3D6B] text-[#9BAAD0] hover:text-[#F4F7FC] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!previewUrl}
              onClick={handleDownload}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2 rounded-md font-bold transition-colors cursor-pointer",
                !previewUrl
                  ? "bg-[#121D3A] text-[#7082AD] cursor-not-allowed"
                  : "bg-[#FDB827] text-[#070B19] hover:bg-[#E5A31A]"
              )}
            >
              <Download className="w-4 h-4" />
              <span>Descargar PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
