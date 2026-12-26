"use client";

import React from "react";
import { X, Download, FileText, ExternalLink } from "lucide-react";
import { WeeklyRosterMeta } from "@/data/roster-data";

interface PdfViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  meta: WeeklyRosterMeta;
}

export function PdfViewerModal({ isOpen, onClose, meta }: PdfViewerModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#040711]/85"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-md bg-[#0D152B] border border-[#2A3D6B] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del Modal */}
        <div className="flex items-center justify-between p-4 border-b border-[#1D2B4E] bg-[#0D152B]">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-md bg-red-500/15 border border-red-500/40 flex items-center justify-center text-red-400">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base tracking-wide text-[#F4F7FC] flex items-center gap-2">
                <span>Boletín Oficial LVBP · Semana {meta.weekNumber}</span>
                <span className="font-sans text-[11px] tabular-data font-bold px-1.5 py-0.5 rounded bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/30">
                  {meta.totalActive} Jugadores
                </span>
              </h3>
              <p className="text-xs text-[#9BAAD0]">
                Emitido el {meta.officialDate} · Leones del Caracas
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <a
              href={meta.pdfUrl}
              download="Leones_20261013.pdf"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FDB827] hover:bg-[#E5A31A] text-[#070B19] font-bold text-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar PDF</span>
            </a>

            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A] transition-colors cursor-pointer"
              aria-label="Cerrar visor"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Visor Iframe Embebido */}
        <div className="flex-1 p-2 sm:p-4 bg-[#070B19] overflow-hidden min-h-[500px]">
          <iframe
            src={meta.pdfUrl}
            title="Boletín Oficial de Roster Leones del Caracas"
            className="w-full h-full min-h-[480px] rounded-md border border-[#1D2B4E] bg-white"
          />
        </div>

        {/* Pie con Fuente Oficial */}
        <div className="p-3 border-t border-[#1D2B4E] bg-[#0D152B] flex flex-col sm:flex-row items-center justify-between text-xs text-[#9BAAD0] gap-2">
          <span>Fuente: {meta.source}</span>
          <a
            href="https://sapven.com/download/Leones_20261013.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-[#FDB827] hover:underline"
          >
            <span>Enlace Servidor Sapven</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
