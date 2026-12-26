"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Tv,
  Trophy,
  Calendar,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomNavItem {
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
  isAction?: boolean;
}

const bottomNavItems: BottomNavItem[] = [
  { name: "Inicio", href: "/", icon: LayoutDashboard },
  { name: "En Vivo", href: "/game-center", icon: Tv },
  { name: "Posiciones", href: "/standings", icon: Trophy },
  { name: "Calendario", href: "/calendario", icon: Calendar },
  { name: "Más", href: "#menu", icon: Menu, isAction: true },
];

export function BottomNav() {
  const pathname = usePathname();

  const handleOpenDrawer = (e: React.MouseEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("toggle-mobile-drawer"));
    }
  };

  return (
    <nav
      aria-label="Navegación inferior móvil"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 landscape-compact-nav bg-[var(--surface-canvas)] border-t border-[var(--border-subtle)] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {bottomNavItems.map((item) => {
          const isActive =
            !item.isAction &&
            (item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`));
          const Icon = item.icon;

          if (item.isAction) {
            return (
              <button
                key={item.name}
                type="button"
                onClick={handleOpenDrawer}
                aria-label="Abrir menú completo de secciones"
                className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-2 rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors group"
              >
                <div className="flex items-center justify-center p-1 rounded-md group-hover:bg-[var(--surface-raised)] transition-colors">
                  <Icon
                    aria-hidden="true"
                    className="w-5 h-5 group-hover:text-[var(--accent-gold)] transition-colors"
                  />
                </div>
                <span className="text-xs font-medium mt-0.5 text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)]">
                  {item.name}
                </span>
              </button>
            );
          }

          return (
            <Link
              key={item.name}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-2 rounded-md transition-colors relative group",
                isActive
                  ? "text-[var(--accent-gold)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              )}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 w-8 h-0.5 bg-[var(--accent-gold)]"
                />
              )}
              <div
                className={cn(
                  "flex items-center justify-center p-1 rounded-md transition-colors",
                  isActive
                    ? "bg-[var(--surface-row-caracas)]"
                    : "group-hover:bg-[var(--surface-raised)]"
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "w-5 h-5 transition-colors",
                    isActive
                      ? "text-[var(--accent-gold)]"
                      : "text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)]"
                  )}
                />
              </div>
              <span
                className={cn(
                  "text-xs mt-0.5",
                  isActive
                    ? "font-semibold text-[var(--accent-gold)]"
                    : "font-medium text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)]"
                )}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
