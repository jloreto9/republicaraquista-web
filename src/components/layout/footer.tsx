import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="w-full border-t border-white/[0.07] bg-[#080D1A] mt-12 py-6">
      <div className="max-w-[1440px] mx-auto px-4 xl:px-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-white/[0.14] bg-[#11192E] p-0.5 flex items-center justify-center shrink-0">
              <Image
                src="/assets/logo.png"
                alt="República Caraquista"
                width={26}
                height={26}
                className="object-contain"
              />
            </div>
            <div>
              <div className="text-[15px] font-semibold tracking-tight text-[var(--ink-primary)] leading-none">
                República{" "}
                <span className="text-[var(--accent-gold)]">Caraquista</span>
              </div>
              <div className="text-xs text-[var(--ink-secondary)] mt-1">
                Analítica y seguimiento de Leones del Caracas y la LVBP
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:items-end text-[13px]">
            <div className="text-[var(--ink-secondary)] font-medium flex items-center justify-center sm:justify-end gap-1.5">
              <span>Desarrollado y modelado por</span>
              <span className="font-semibold text-[var(--accent-gold)]">
                Jorge Leonardo Loreto
              </span>
            </div>
            <div className="flex items-center justify-center sm:justify-end gap-2 text-xs mt-1">
              <a
                href="https://x.com/JorgeLoreto"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent-gold)] hover:underline"
              >
                @JorgeLoreto
              </a>
              <span className="text-[var(--ink-muted)]" aria-hidden="true">
                ·
              </span>
              <a
                href="https://x.com/RepubCaraquista"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent-gold)] hover:underline"
              >
                @RepubCaraquista
              </a>
              <span className="text-[var(--ink-muted)]" aria-hidden="true">
                ·
              </span>
              <span className="text-[var(--ink-secondary)]">MLB Stats API</span>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--ink-muted)] gap-2 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
            <span>© 2026 Jorge Leonardo Loreto · Todos los derechos reservados</span>
            <span className="hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <Link
              href="/privacidad"
              className="text-[var(--ink-secondary)] hover:text-[var(--accent-gold)] underline underline-offset-2 transition-colors"
            >
              Política de Privacidad
            </Link>
          </div>
          <span className="text-[var(--ink-secondary)]">
            Econ. &amp; Data Scientist · Béisbol LVBP
          </span>
        </div>
      </div>
    </footer>
  );
}
