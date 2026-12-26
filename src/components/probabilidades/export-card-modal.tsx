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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#040711]/85 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-md bg-[#0D152B] border border-[#2A3D6B] p-5 sm:p-6 text-[#F4F7FC] my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#1D2B4E]">
          <div className="flex items-center space-x-2.5">
            <span className="p-1.5 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-[#FDB827]">
              <ImageIcon className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#F4F7FC]">
                Exportar tarjeta de probabilidades
              </h2>
              <p className="text-xs text-[#9BAAD0]">
                Gráfica profesional optimizada para difusión en redes sociales (300 DPI).
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar modal de exportación"
            className="p-1.5 rounded-md text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Conmutador Dual de Formato (1:1 vs 9:16) ── */}
        <div className="mt-4 flex items-center justify-center">
          <div className="p-1 rounded-md bg-[#070B19] border border-[#1D2B4E] flex space-x-1">
            <button
              onClick={() => {
                if (format !== "square") setPreview(null);
                setFormat("square");
              }}
              className={cn(
                "px-4 py-2 rounded text-xs font-bold transition-colors cursor-pointer",
                format === "square"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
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
                "px-4 py-2 rounded text-xs font-bold transition-colors cursor-pointer",
                format === "story"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              Vertical 9:16 (Stories / WhatsApp)
            </button>
          </div>
        </div>

        {/* ── Previsualización en Vivo ── */}
        <div className="mt-4 relative min-h-[300px] max-h-[460px] flex items-center justify-center rounded-md bg-[#070B19] border border-[#1D2B4E] p-3 overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center space-y-2 text-[#9BAAD0] text-xs">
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
                "h-auto w-auto max-h-[420px] max-w-full object-contain rounded-md border border-[#2A3D6B]",
                format === "story" ? "aspect-[9/16]" : "aspect-square"
              )}
            />
          ) : (
            <span className="text-xs text-[#7F91BD]">Error al renderizar tarjeta.</span>
          )}
        </div>

        {/* ── Footer del Modal y Descarga ── */}
        <div className="mt-4 pt-3 border-t border-[#1D2B4E] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-[#9BAAD0] text-center sm:text-left">
            Sellado oficial canónico: <strong className="text-[#F4F7FC]">@republicaraquista • Jorge Leonardo Loreto</strong>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-md font-bold bg-[#121D3A] border border-[#1D2B4E] hover:border-[#2A3D6B] text-[#9BAAD0] hover:text-[#F4F7FC] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              disabled={!previewUrl}
              onClick={handleDownload}
              className={cn(
                "flex items-center space-x-1.5 px-4 py-2 rounded-md font-bold transition-colors cursor-pointer",
                !previewUrl
                  ? "bg-[#121D3A] text-[#7F91BD] cursor-not-allowed"
                  : "bg-[#FDB827] text-[#070B19] hover:bg-[#E5A31A]"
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
