"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Tv,
  Trophy,
  BarChart3,
  Grid2x2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomNavItem {
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
}

const bottomNavItems: BottomNavItem[] = [
  { name: "Leones", href: "/", icon: LayoutDashboard },
  { name: "En Vivo", href: "/game-center", icon: Tv },
  { name: "Posiciones", href: "/standings", icon: Trophy },
  { name: "Stats", href: "/individuales", icon: BarChart3 },
  { name: "Más", href: "/mas", icon: Grid2x2 },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación inferior móvil"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 landscape-compact-nav bg-[#080D1A]/95 backdrop-blur-md border-t border-white/[0.07] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {bottomNavItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-2 rounded-lg transition-colors relative group",
                isActive
                  ? "text-[var(--accent-gold)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              )}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 w-8 h-0.5 rounded-full bg-[var(--accent-gold)]"
                />
              )}
              <div
                className={cn(
                  "flex items-center justify-center p-1 rounded-md transition-colors",
                  isActive
                    ? "bg-[#15213F]"
                    : "group-hover:bg-[#11192E]"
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
