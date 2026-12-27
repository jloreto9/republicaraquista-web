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
    <header className="border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 sm:px-6 lg:px-8 py-4">
      <div className="max-w-[1800px] mx-auto">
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
