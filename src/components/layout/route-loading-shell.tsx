import React from "react";

export type RouteLoadingVariant =
  | "default"
  | "game-center"
  | "standings"
  | "stats";

interface RouteLoadingShellProps {
  variant?: RouteLoadingVariant;
  label?: string;
}

/**
 * Esqueleto ligero de carga (Server Component puro, sin JS de cliente) para
 * habilitar prefetch parcial y transiciones inmediatas en rutas dinámicas.
 * Respeta DESIGN.md: superficies planas navy sin blur, glow ni animate-pulse.
 */
export function RouteLoadingShell({
  variant = "default",
  label = "Cargando sección...",
}: RouteLoadingShellProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="flex-1 flex flex-col min-h-[65vh] w-full"
    >
      <span className="sr-only">{label}</span>

      {/* Barra superior fina de progreso sin desplazamiento de layout */}
      <div
        aria-hidden="true"
        className="h-0.5 w-full overflow-hidden bg-white/[0.05]"
      >
        <div className="route-loading-bar h-full w-1/3 bg-[var(--accent-gold)]" />
      </div>

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 xl:px-6 py-4 sm:py-5 space-y-5">
        {variant === "game-center" && (
          <>
            <div className="h-24 rounded-xl bg-[#11192E] border border-white/[0.07]" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 h-72 rounded-xl bg-[#11192E] border border-white/[0.07]" />
              <div className="lg:col-span-5 h-72 rounded-xl bg-[#11192E] border border-white/[0.07]" />
            </div>
          </>
        )}

        {variant === "standings" && (
          <>
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="h-9 w-28 rounded-lg bg-[#11192E] border border-white/[0.07]" />
              <div className="h-9 w-32 rounded-lg bg-[#11192E] border border-white/[0.07]" />
              <div className="h-9 w-28 rounded-lg bg-[#11192E] border border-white/[0.07]" />
            </div>
            <div className="rounded-xl bg-[#11192E] border border-white/[0.07] divide-y divide-white/[0.06]">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="h-12 px-4 flex items-center justify-between gap-4">
                  <div className="h-3.5 w-40 rounded bg-[#17223B]" />
                  <div className="h-3.5 w-24 rounded bg-[#17223B]" />
                </div>
              ))}
            </div>
          </>
        )}

        {variant === "stats" && (
          <>
            <div className="h-16 rounded-xl bg-[#11192E] border border-white/[0.07]" />
            <div className="flex items-center gap-2">
              <div className="h-9 w-24 rounded-lg bg-[#11192E] border border-white/[0.07]" />
              <div className="h-9 w-24 rounded-lg bg-[#11192E] border border-white/[0.07]" />
              <div className="h-9 w-24 rounded-lg bg-[#11192E] border border-white/[0.07]" />
            </div>
            <div className="rounded-xl bg-[#11192E] border border-white/[0.07] divide-y divide-white/[0.06]">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div key={idx} className="h-11 px-4 flex items-center justify-between gap-4">
                  <div className="h-3.5 w-44 rounded bg-[#17223B]" />
                  <div className="h-3.5 w-28 rounded bg-[#17223B]" />
                </div>
              ))}
            </div>
          </>
        )}

        {variant === "default" && (
          <>
            <div className="h-11 rounded-xl bg-[#11192E] border border-white/[0.07]" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-20 rounded-xl bg-[#11192E] border border-white/[0.07]"
                />
              ))}
            </div>
            <div className="h-64 rounded-xl bg-[#11192E] border border-white/[0.07]" />
          </>
        )}
      </div>
    </div>
  );
}
