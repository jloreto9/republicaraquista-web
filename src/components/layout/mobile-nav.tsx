"use client";

import Link from "next/link";
import Image from "next/image";
import { ShareButton } from "./share-button";
import { GlobalPlayerSearch } from "./global-player-search";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { RadioHeaderButton } from "@/components/radio/radio-header-button";

export function MobileNav() {
  return (
    <header className="lg:hidden h-[calc(3.25rem+env(safe-area-inset-top,0px))] pt-[env(safe-area-inset-top,0px)] landscape-compact-header bg-[#080D1A]/95 backdrop-blur-md border-b border-white/[0.06] px-4 px-safe flex items-center justify-between sticky top-0 z-40 shrink-0">
      <Link href="/" className="flex items-center gap-2 min-w-0">
        <div className="relative w-8 h-8 logo-container rounded-lg overflow-hidden border border-white/[0.14] bg-[#11192E] p-0.5 flex items-center justify-center shrink-0">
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
        <GlobalPlayerSearch
          compact
          className="rounded-lg bg-[#11192E] border-white/[0.08]"
        />
        <RadioHeaderButton />
        <NotificationBell className="p-2 rounded-lg bg-[#11192E] border border-white/[0.08] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-white/[0.16]" />
        <ShareButton
          compact
          className="[&>button]:rounded-lg [&>button]:bg-[#11192E] [&>button]:border-white/[0.08] [&>button]:text-[var(--ink-secondary)]"
        />
      </div>
    </header>
  );
}
