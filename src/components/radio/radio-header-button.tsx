"use client";

import React from "react";
import { Radio } from "lucide-react";
import { useRadio } from "@/context/radio-context";
import { cn } from "@/lib/utils";

interface RadioHeaderButtonProps {
  className?: string;
}

export function RadioHeaderButton({ className }: RadioHeaderButtonProps) {
  const { isPlaying, isExpanded, setIsExpanded, status } = useRadio();
  const isActive = isPlaying || status === "buffering";

  return (
    <button
      type="button"
      onClick={() => setIsExpanded((prev) => !prev)}
      aria-label="Abrir circuito radial de Leones"
      aria-pressed={isExpanded || isPlaying}
      title={isPlaying ? "Circuito radial en vivo" : "Circuito radial de Leones"}
      className={cn(
        "relative inline-flex items-center justify-center p-2 rounded-lg border transition-colors",
        isActive || isExpanded
          ? "bg-[#15213F] border-[#FDB827]/60 text-[var(--accent-gold)]"
          : "bg-[#11192E] border-white/[0.08] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[#17223B] hover:border-white/[0.16]",
        className
      )}
    >
      <Radio className="w-4 h-4" aria-hidden="true" />
      {isPlaying && (
        <span
          aria-hidden="true"
          className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[var(--status-live)] ring-2 ring-[#080D1A]"
        />
      )}
    </button>
  );
}
