"use client";

import React from "react";
import { PercentileMetricItem } from "@/lib/percentiles-engine";
import {
  getPercentileBadgeTextColor,
  getPercentileColor,
} from "@/lib/percentile-colors";

export interface PercentileSlidersProps {
  title?: string;
  subtitle?: string;
  items: PercentileMetricItem[];
  sampleBadge?: string;
  emptyMessage?: string;
  compact?: boolean;
}

export function PercentileSliders({
  title = "Percentiles LVBP",
  subtitle,
  items,
  sampleBadge,
  emptyMessage = "No hay suficientes registros calificados en la LVBP para calcular percentiles.",
  compact = false,
}: PercentileSlidersProps) {
  return (
    <section
      aria-label={title}
      className="rounded-xl bg-[#11192E] border border-white/[0.07] overflow-hidden"
    >
      {/* Cabecera editorial y leyenda Savant */}
      <div className="px-4 py-3 bg-[#080D1A]/70 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-[#F4F7FC] tracking-tight">
              {title}
            </h3>
            {sampleBadge && (
              <span className="px-2 py-0.5 rounded-lg bg-[#17223B] border border-white/[0.08] text-xs font-medium text-[#FDB827]">
                {sampleBadge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-[#9BAAD0] mt-0.5">{subtitle}</p>
          )}
        </div>

        {/* Leyenda superior: Bajo / Promedio / Élite */}
        <div
          aria-label="Escala de percentiles"
          className="flex items-center gap-3 text-xs text-[#9BAAD0] shrink-0"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: getPercentileColor(0) }}
              aria-hidden="true"
            />
            <span>Bajo</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: getPercentileColor(50) }}
              aria-hidden="true"
            />
            <span>Promedio</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: getPercentileColor(100) }}
              aria-hidden="true"
            />
            <span>Élite</span>
          </span>
        </div>
      </div>

      {/* Cuerpo de sliders */}
      {items.length === 0 ? (
        <div className="px-4 py-6 text-center text-xs text-[#9BAAD0]">
          {emptyMessage}
        </div>
      ) : (
        <div
          role="list"
          className={
            compact
              ? "divide-y divide-white/[0.05] px-4 py-1.5"
              : "divide-y divide-white/[0.05] px-4 py-2"
          }
        >
          {items.map((item) => {
            const pct = item.percentile;
            const hasPct = pct !== null && Number.isFinite(pct);
            const clampedPct = hasPct ? Math.max(0, Math.min(100, pct)) : 50;
            const fillColor = hasPct ? getPercentileColor(clampedPct) : "#334155";
            const badgeTextColor = hasPct
              ? getPercentileBadgeTextColor(clampedPct)
              : "#9BAAD0";

            return (
              <div
                key={item.id}
                role="listitem"
                aria-label={`${item.label}: ${item.formattedValue}, ${
                  hasPct ? `percentil ${clampedPct} de 100` : "sin percentil disponible"
                }`}
                className={`grid grid-cols-[minmax(112px,156px)_1fr_64px] sm:grid-cols-[172px_1fr_72px] items-center gap-3 ${
                  compact ? "py-2" : "py-2.5"
                }`}
              >
                {/* Nombre de la métrica */}
                <div className="min-w-0">
                  <span
                    title={item.description}
                    className="block text-[13px] font-medium text-[#F4F7FC] truncate"
                  >
                    {item.label}
                  </span>
                </div>

                {/* Barra 0–100 con línea vertical punteada en 50 y círculo de percentil */}
                <div className="relative h-7 flex items-center px-3.5">
                  <div className="relative w-full h-2 rounded-full bg-[#0B1224] border border-white/[0.08]">
                    {/* Línea vertical punteada en percentil 50 */}
                    <span
                      aria-hidden="true"
                      className="absolute left-1/2 -top-2 -bottom-2 border-l border-dashed border-[#7F91BD]/65 pointer-events-none"
                    />

                    {/* Relleno coloreado 0 -> percentil */}
                    {hasPct && (
                      <div
                        className="h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
                        style={{
                          width: `${clampedPct}%`,
                          backgroundColor: fillColor,
                        }}
                      />
                    )}

                    {/* Círculo indicador con número de percentil */}
                    <span
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold tabular-nums border-2 border-[#0D152B] transition-[left] duration-300 motion-reduce:transition-none"
                      style={{
                        left: hasPct ? `${clampedPct}%` : "50%",
                        backgroundColor: hasPct ? fillColor : "#121D3A",
                        color: badgeTextColor,
                      }}
                    >
                      {hasPct ? clampedPct : "--"}
                    </span>
                  </div>
                </div>

                {/* Valor bruto alineado a la derecha */}
                <div className="text-right text-[13px] font-semibold tabular-nums text-[#F4F7FC]">
                  {item.formattedValue}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
