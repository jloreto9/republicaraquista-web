"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { GameProjection } from "@/types/probabilidades";
import { generateProbabilidadesCardBlob } from "@/lib/probabilidades-card-canvas";
import { X, Download, Loader2, Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ExportCardModalProps {
  onClose: () => void;
  dateStr: string;
  projections: GameProjection[];
}

export function ExportCardModal({
  onClose,
  dateStr,
  projections,
}: ExportCardModalProps) {
  const [format, setFormat] = useState<"square" | "story">("square");
  const [preview, setPreview] = useState<{
    format: "square" | "story";
    url: string | null;
  } | null>(null);

  useEffect(() => {
    let active = true;
    let url: string | null = null;
    generateProbabilidadesCardBlob(dateStr, projections, format)
      .then((blob) => {
        if (!active) return;
        url = blob ? URL.createObjectURL(blob) : null;
        setPreview({ format, url });
      })
      .catch(() => {
        if (active) setPreview({ format, url: null });
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [format, dateStr, projections]);

  const loading = preview?.format !== format;
  const previewUrl = loading ? null : preview?.url;

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement("a");
    link.href = previewUrl;
    link.download = `republicaraquista_probabilidades_${dateStr}_${format}.png`;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-2xl bg-[#0D152B] border border-[#FDB827]/40 shadow-2xl p-5 sm:p-6 text-slate-100 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#1E2B4D]">
          <div className="flex items-center space-x-2">
            <span className="p-1.5 rounded-lg bg-[#FDB827]/20 text-[#FDB827]">
              <ImageIcon className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-white">
                Exportar tarjeta de probabilidades
              </h2>
              <p className="text-xs text-slate-400">
                Gráfica profesional optimizada para difusión en redes sociales (300 DPI).
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Conmutador Dual de Formato (1:1 vs 9:16) ── */}
        <div className="mt-4 flex items-center justify-center">
          <div className="p-1 rounded-xl bg-[#070B19] border border-[#1E2B4D] flex space-x-1">
            <button
              onClick={() => {
                if (format !== "square") setPreview(null);
                setFormat("square");
              }}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-bold transition-all",
                format === "square"
                  ? "bg-[#FDB827] text-[#070B19] shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              Cuadrado 1:1 (Twitter / Feed)
            </button>
            <button
              onClick={() => {
                if (format !== "story") setPreview(null);
                setFormat("story");
              }}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-bold transition-all",
                format === "story"
                  ? "bg-[#FDB827] text-[#070B19] shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              Vertical 9:16 (Stories / WhatsApp)
            </button>
          </div>
        </div>

        {/* ── Previsualización en Vivo ── */}
        <div className="mt-4 relative min-h-[300px] max-h-[460px] flex items-center justify-center rounded-xl bg-[#070B19] border border-[#1E2B4D] p-3 overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center space-y-2 text-slate-400 text-xs">
              <Loader2 className="w-8 h-8 animate-spin text-[#FDB827]" />
              <span>Renderizando tarjeta HD en Canvas 300 DPI...</span>
            </div>
          ) : previewUrl ? (
            <Image
              unoptimized
              width={format === "story" ? 1080 : 2400}
              height={format === "story" ? 1920 : 2400}
              src={previewUrl}
              alt="Previsualización de Tarjeta de Probabilidades"
              className={cn(
                "h-auto w-auto max-h-[420px] max-w-full object-contain rounded-lg shadow-xl border border-slate-800",
                format === "story" ? "aspect-[9/16]" : "aspect-square"
              )}
            />
          ) : (
            <span className="text-xs text-slate-500">Error al renderizar tarjeta.</span>
          )}
        </div>

        {/* ── Footer del Modal y Descarga ── */}
        <div className="mt-4 pt-3 border-t border-[#1E2B4D] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-slate-400 text-center sm:text-left">
            Sellado oficial canónico: <strong className="text-slate-200">@republicaraquista • Jorge Leonardo Loreto</strong>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-bold bg-[#1E2B4D] text-slate-300 hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              disabled={!previewUrl}
              onClick={handleDownload}
              className={cn(
                "flex items-center space-x-1.5 px-4 py-2 rounded-xl font-bold transition-all shadow-md",
                !previewUrl
                  ? "bg-slate-700 text-slate-400 cursor-not-allowed"
                  : "bg-[#FDB827] text-[#070B19] hover:bg-[#E5A520]"
              )}
            >
              <Download className="w-4 h-4" />
              <span>Descargar Imagen PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
