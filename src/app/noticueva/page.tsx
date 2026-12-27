import { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { NotiCuevaFeed } from "@/components/noticueva/noticueva-feed";
import { getNotiCuevaPosts } from "@/lib/noticueva-service";
import { getActiveSeason } from "@/lib/constants";
import { Newspaper, Lock, ExternalLink, UserCheck } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "NotiCueva por Gilberto Méndez | REPUBLICARAQUISTAPP",
  description:
    "Espacio editorial de República Caraquista: noticias, notas exclusivas e impresiones del dugout de los Leones del Caracas por Gilberto Méndez.",
};

export const revalidate = 60; // ISR: Actualización cada 60 segundos en Edge

export default async function NotiCuevaPage() {
  const activeSeason = await getActiveSeason();
  const posts = await getNotiCuevaPosts();

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <Header
        title="NotiCueva por Gilberto Méndez"
        subtitle="Crónicas, Notas del Dugout & Pulso de los Leones del Caracas"
        season={activeSeason}
      />

      <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
        {/* Banner de Identidad Editorial Principal */}
        <section className="p-4 sm:p-6 rounded-md bg-[#0D152B] border border-[#1D2B4E] border-l-4 border-l-[#FDB827] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-md bg-[#121D3A] border border-[#2A3D6B] flex items-center justify-center text-[#FDB827] shrink-0">
              <Newspaper className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F7FC] tracking-wide">
                NotiCueva <span className="text-[#FDB827]">por Gilberto Méndez</span>
              </h2>
              <p className="text-xs text-[#9BAAD0]">
                Columna editorial oficial — La información caraquista directa desde el terreno y la cueva melenuda.
              </p>
            </div>
          </div>

          <Link
            href="/admin"
            className="flex items-center justify-center space-x-1.5 px-3.5 py-2 rounded-md bg-[#121D3A] hover:bg-[#101C38] border border-[#1D2B4E] hover:border-[#FDB827]/60 text-[#F4F7FC] hover:text-[#FDB827] text-xs font-semibold transition-colors shrink-0 self-start sm:self-auto"
            title="Acceso para redactar notas (Gilberto Méndez)"
          >
            <Lock className="w-3.5 h-3.5 text-[#FDB827]" />
            <span>Acceso Redactor</span>
          </Link>
        </section>

        {/* Layout en 2 Columnas: Notas Editoriales (8 cols) + Lateral Informativo (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna Principal: Artículos de la NotiCueva */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1D2B4E] pb-2">
              <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-wide flex items-center space-x-2">
                <span>Notas Publicadas</span>
                {posts.length > 0 && (
                  <span className="font-sans text-xs tabular-data text-[#9BAAD0] font-normal">
                    ({posts.length})
                  </span>
                )}
              </h3>
              <span className="text-xs text-[#FDB827] font-medium">
                Actualización continua
              </span>
            </div>

            <NotiCuevaFeed initialPosts={posts} />
          </div>

          {/* Columna Lateral: Tarjeta Editorial de Gilberto Méndez y Enlace Oficial a X */}
          <aside className="lg:col-span-4 space-y-5 sticky top-20">
            {/* Tarjeta del Cronista: Gilberto Méndez */}
            <div className="p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-4">
              <div className="flex items-center space-x-3 pb-3 border-b border-[#1D2B4E]">
                <div className="w-12 h-12 rounded-md bg-[#121D3A] border border-[#FDB827]/50 flex items-center justify-center font-display text-base font-bold text-[#FDB827] shrink-0">
                  GM
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-display text-base font-bold text-[#F4F7FC]">
                      Gilberto Méndez
                    </h4>
                    <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href="https://x.com/GilbertoMendez"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#FDB827] hover:underline inline-flex items-center gap-0.5"
                    >
                      @GilbertoMendez
                    </a>
                    <span className="text-[#7F91BD] text-xs">•</span>
                    <p className="text-xs text-[#9BAAD0]">
                      Cronista Oficial
                    </p>
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#9BAAD0] leading-relaxed">
                Voz editorial y cobertura exclusiva de la cueva caraquista. Impresiones del dugout, movimientos de róster, declaraciones de los protagonistas y análisis directo desde el terreno.
              </p>

            </div>

            {/* Tarjeta de la Cuenta Oficial en 𝕏 (@RepubCaraquista) */}
            <div className="p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-[#1D2B4E]">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded bg-[#070B19] border border-[#1D2B4E] flex items-center justify-center text-[#F4F7FC] font-black text-sm">
                    𝕏
                  </div>
                  <div>
                    <h4 className="font-display text-sm font-bold text-[#F4F7FC] leading-tight">
                      RepubliCaraquista ®©
                    </h4>
                    <span className="text-xs text-[#FDB827]">
                      @RepubCaraquista
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#9BAAD0] leading-relaxed">
                Sigue la cuenta oficial en 𝕏 para cobertura en vivo jugada a jugada, alineaciones confirmadas, videos del juego e interacción con la fanaticada melenuda.
              </p>

              <a
                href="https://x.com/RepubCaraquista"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-md bg-[#121D3A] hover:bg-[#101C38] border border-[#1D2B4E] hover:border-[#FDB827]/60 text-[#F4F7FC] hover:text-[#FDB827] text-xs font-bold flex items-center justify-center space-x-2 transition-colors group"
              >
                <span>Abrir @RepubCaraquista en 𝕏</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#FDB827] group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
