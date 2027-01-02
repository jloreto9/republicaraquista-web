"use client";

import { useState } from "react";
import { Loader2, UserPlus, X } from "lucide-react";
import type { QuinielaProfileSummary } from "@/types/quiniela";

interface QuinielaAliasModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (profile: QuinielaProfileSummary) => void;
}

export function QuinielaAliasModal({
  isOpen,
  onClose,
  onCreated,
}: QuinielaAliasModalProps) {
  const [alias, setAlias] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/quiniela/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alias }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        profile?: QuinielaProfileSummary;
        error?: string;
      };
      if (!res.ok || !json.profile) {
        setError(json.error || "No se pudo crear tu alias.");
        return;
      }
      onCreated(json.profile);
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Crear alias para La Quiniela Caraquista"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#FDB827]/35 bg-[#0D152B] p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-[#FDB827]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#F4F7FC]">
              Elige tu alias caraquista
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9BAAD0] transition hover:bg-white/10 hover:text-white"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-[#9BAAD0]">
          Sin registro ni contraseñas. Tu alias aparecerá en la tabla de
          posiciones y quedará vinculado automáticamente a este navegador.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="quiniela-alias-input"
              className="mb-1 block text-xs font-semibold text-[#C5D1EE]"
            >
              Alias (3 a 20 caracteres, letras, números o _)
            </label>
            <input
              id="quiniela-alias-input"
              type="text"
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              placeholder="ej. jorge_leones"
              maxLength={20}
              autoFocus
              required
              className="w-full rounded-xl border border-[#1D2B4E] bg-[#070D19] px-3.5 py-2.5 text-sm text-[#F4F7FC] placeholder-[#6F7FA8] outline-none transition focus:border-[#FDB827]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-red-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || alias.trim().length < 3}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FDB827] px-4 py-2.5 text-sm font-bold text-[#070D19] transition hover:bg-[#E5A31A] disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Guardar alias y mis pronósticos
          </button>
        </form>
      </div>
    </div>
  );
}
