import React from "react";

interface HeaderProps {
  title: string;
  subtitle?: string;
  season?: number;
}

export function Header({
  title,
  subtitle = "Estadísticas y seguimiento en vivo · LVBP",
}: HeaderProps) {
  return (
    <header className="w-full border-b border-white/[0.07] bg-[#080D1A]">
      <div className="max-w-[1440px] mx-auto px-4 xl:px-6 py-4">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--ink-primary)] leading-snug">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)] max-w-[75ch] leading-snug">
            {subtitle}
          </p>
        )}
      </div>
    </header>
  );
}
