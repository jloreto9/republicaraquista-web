"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ACTIVE_SEASON, formatSeason } from "@/lib/constants";
import { ShareButton } from "./share-button";
import { GlobalPlayerSearch } from "./global-player-search";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { mobileDrawerGroups } from "./nav-data";

export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const closeDrawer = () => setIsOpen(false);

  useEffect(() => {
    const handleToggle = () => setIsOpen((prev) => !prev);
    const handleOpen = () => setIsOpen(true);
    const handleClose = () => setIsOpen(false);

    window.addEventListener("toggle-mobile-drawer", handleToggle);
    window.addEventListener("open-mobile-drawer", handleOpen);
    window.addEventListener("close-mobile-drawer", handleClose);

    return () => {
      window.removeEventListener("toggle-mobile-drawer", handleToggle);
      window.removeEventListener("open-mobile-drawer", handleOpen);
      window.removeEventListener("close-mobile-drawer", handleClose);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <>
      {/* Barra Superior Móvil (< lg) */}
      <header className="lg:hidden h-[calc(3.5rem+env(safe-area-inset-top,0px))] pt-[env(safe-area-inset-top,0px)] landscape-compact-header bg-[var(--surface-canvas)] border-b border-[var(--border-subtle)] px-4 px-safe flex items-center justify-between sticky top-0 z-40 shrink-0">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          <div className="relative w-8 h-8 logo-container rounded-md overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-raised)] p-0.5 flex items-center justify-center shrink-0">
            <Image
              src="/assets/logo.png"
              alt="República Caraquista"
              width={28}
              height={28}
              className="object-contain"
              priority
            />
          </div>
          <span className="font-semibold text-[15px] tracking-tight text-[var(--ink-primary)] leading-none truncate">
            República{" "}
            <span className="text-[var(--accent-gold)]">Caraquista</span>
          </span>
        </Link>

        <div className="flex items-center gap-1.5 shrink-0">
          <GlobalPlayerSearch compact />
          <NotificationBell className="p-2 rounded-md bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)]" />
          <ShareButton
            compact
            className="[&>button]:rounded-md [&>button]:bg-[var(--surface-raised)] [&>button]:border-[var(--border-subtle)] [&>button]:text-[var(--ink-secondary)]"
          />
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
            aria-expanded={isOpen}
            className="p-2 rounded-md bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors"
          >
            {isOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Backdrop Oscuro */}
      {isOpen && (
        <div
          onClick={closeDrawer}
          aria-hidden="true"
          className="fixed inset-0 bg-black/75 z-50 lg:hidden transition-opacity"
        />
      )}

      {/* Drawer Lateral Móvil / Tablet (montado solo cuando está abierto para 0px overflow horizontal) */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menú principal de navegación"
          className="fixed top-0 right-0 bottom-0 w-72 bg-[var(--surface-canvas)] border-l border-[var(--border-subtle)] z-[60] flex flex-col lg:hidden"
        >
          {/* Cabecera del Drawer */}
          <div className="p-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] border-b border-[var(--border-subtle)] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="relative w-8 h-8 rounded-md overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-raised)] p-0.5 flex items-center justify-center shrink-0">
                <Image
                  src="/assets/logo.png"
                  alt="República Caraquista"
                  width={28}
                  height={28}
                  className="object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-[15px] text-[var(--ink-primary)] leading-tight">
                  Más{" "}
                  <span className="text-[var(--accent-gold)]">secciones</span>
                </span>
                <span className="text-xs text-[var(--ink-muted)]">
                  LVBP · Leones del Caracas
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Cerrar menú"
              className="p-1.5 rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Lista de Navegación: Lo más buscado + Analítica Avanzada */}
          <nav
            aria-label="Menú completo"
            className="flex-1 p-3 space-y-4 overflow-y-auto"
          >
            {mobileDrawerGroups.map((group) => (
              <div key={group.id} className="space-y-1">
                <div className="px-2.5 py-1 text-xs font-semibold text-[var(--ink-muted)]">
                  {group.category}
                </div>
                {group.items.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;
                  const showDescription = group.id === "analitica-avanzada";

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      onClick={closeDrawer}
                      className={cn(
                        "flex items-start gap-3 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors min-h-[40px] border-l-2",
                        isActive
                          ? "border-[var(--accent-gold)] bg-[var(--surface-row-caracas)] text-[var(--accent-gold)] font-semibold"
                          : "border-transparent text-[var(--ink-primary)] hover:bg-[var(--surface-raised)]"
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        className={cn(
                          "w-4 h-4 mt-0.5 shrink-0",
                          isActive
                            ? "text-[var(--accent-gold)]"
                            : "text-[var(--ink-muted)]"
                        )}
                      />
                      <div className="min-w-0">
                        <div className="leading-snug">{item.name}</div>
                        {showDescription && item.description && (
                          <p className="text-xs font-normal text-[var(--ink-muted)] leading-snug mt-0.5">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Footer del Drawer con Créditos */}
          <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--surface-raised)] space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)] tabular-data">
              <span>Temporada {formatSeason(ACTIVE_SEASON)}</span>
              <span className="font-semibold text-[var(--accent-gold)]">
                LVBP
              </span>
            </div>
            <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-col gap-0.5">
              <span className="text-xs text-[var(--ink-muted)]">
                Desarrollado y modelado por
              </span>
              <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                Jorge Leonardo Loreto
              </span>
              <div className="flex items-center gap-2 mt-0.5 text-xs">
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
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
