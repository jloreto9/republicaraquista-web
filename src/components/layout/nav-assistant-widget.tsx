"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  MessageCircleQuestion,
  X,
  Send,
  ArrowRight,
  Radio,
  Loader2,
} from "lucide-react";
import { useRadio } from "@/context/radio-context";
import type { NavAssistantLink } from "@/lib/nav-assistant-catalog";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  links?: NavAssistantLink[];
}

const QUICK_PROMPTS = [
  "¿Dónde veo los números de un jugador?",
  "¿Dónde está Leones Stats?",
  "¿Cómo veo jugadores históricos?",
  "¿Dónde veo el número mágico?",
] as const;

function renderSimpleBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#F4F7FC]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function NavAssistantWidget() {
  const { isPlaying, isExpanded, setIsExpanded } = useRadio();
  const radioVisible = isPlaying || isExpanded;

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const msgSeqRef = useRef(0);

  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, isOpen]);

  const askQuestion = async (raw: string) => {
    const question = raw.trim();
    if (!question || loading) return;

    const userId = `u-${++msgSeqRef.current}`;
    const userMsg: ChatMessage = {
      id: userId,
      role: "user",
      text: question,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/nav-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const json = (await res.json()) as {
        answer?: string;
        links?: NavAssistantLink[];
        error?: string;
      };

      if (!res.ok) {
        const errId = `a-${++msgSeqRef.current}`;
        setMessages((prev) => [
          ...prev,
          {
            id: errId,
            role: "assistant",
            text:
              json.error ||
              "No pude procesar la pregunta ahorita. Intenta de nuevo en un momento.",
          },
        ]);
        return;
      }

      const replyId = `a-${++msgSeqRef.current}`;
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          role: "assistant",
          text:
            json.answer ||
            "Aquí tienes los accesos directos para lo que buscas:",
          links: Array.isArray(json.links) ? json.links : [],
        },
      ]);
    } catch {
      const fallbackId = `a-${++msgSeqRef.current}`;
      setMessages((prev) => [
        ...prev,
        {
          id: fallbackId,
          role: "assistant",
          text: "Error de conexión. Puedes usar el menú Más o el buscador superior.",
          links: [
            { title: "Más · Todas las secciones", href: "/mas" },
            { title: "Perfil de Jugadores", href: "/jugadores" },
          ],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void askQuestion(input);
  };

  const positionClass = radioVisible
    ? "bottom-[calc(9.5rem+env(safe-area-inset-bottom,0px))] lg:bottom-24"
    : "bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-6";

  return (
    <div
      className={`fixed ${positionClass} right-4 lg:right-6 z-40 flex flex-col items-end gap-2.5`}
    >
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Guía RepubliCaraquistApp"
          className="w-[calc(100vw-2rem)] sm:w-[360px] max-h-[68vh] flex flex-col rounded-xl bg-[#11192E] border border-white/[0.12] shadow-2xl overflow-hidden"
        >
          {/* Cabecera */}
          <div className="px-4 py-3 bg-[#0B1224] border-b border-white/[0.07] flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#F4F7FC] leading-tight">
                Guía RepubliCaraquistApp
              </h2>
              <p className="text-xs text-[#9BAAD0] leading-tight mt-0.5 truncate">
                Te digo dónde encontrar cualquier dato en la app
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Cerrar Guía RepubliCaraquistApp"
              className="p-1.5 rounded-lg text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#17223B] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Cuerpo del chat */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 min-h-[180px]">
            {messages.length === 0 ? (
              <div className="space-y-2.5">
                <p className="text-xs text-[#9BAAD0] leading-relaxed">
                  Pregúntame en tus palabras por una sección, estadística o jugador.
                </p>
                <div className="flex flex-col gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void askQuestion(q)}
                      className="text-left text-xs text-[#F4F7FC] px-3 py-2 rounded-lg bg-[#080D1A] border border-white/[0.08] hover:border-[#FDB827]/50 hover:bg-[#17223B] transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1.5 ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3 py-2 text-[13px] leading-relaxed ${
                      msg.role === "user"
                        ? "bg-[#FDB827] text-[#080D1A] font-medium"
                        : "bg-[#080D1A] border border-white/[0.07] text-[#D7E0F5]"
                    }`}
                  >
                    {renderSimpleBold(msg.text)}
                  </div>

                  {msg.role === "assistant" &&
                    msg.links &&
                    msg.links.length > 0 && (
                      <div className="w-full flex flex-col gap-1.5 pl-0.5">
                        {msg.links.map((link) =>
                          link.action === "open-radio" ? (
                            <button
                              key={link.href}
                              type="button"
                              onClick={() => {
                                setIsExpanded(true);
                                setIsOpen(false);
                              }}
                              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#15213F] border border-[#FDB827]/40 hover:border-[#FDB827] text-xs font-semibold text-[#FDB827] transition-colors cursor-pointer"
                            >
                              <span className="inline-flex items-center gap-2 truncate">
                                <Radio className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{link.title}</span>
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          ) : (
                            <Link
                              key={link.href}
                              href={link.href}
                              onClick={() => setIsOpen(false)}
                              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#15213F] border border-white/[0.1] hover:border-[#FDB827]/60 text-xs font-semibold text-[#F4F7FC] hover:text-[#FDB827] transition-colors"
                            >
                              <span className="truncate">{link.title}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#FDB827] shrink-0" />
                            </Link>
                          )
                        )}
                      </div>
                    )}
                </div>
              ))
            )}

            {loading && (
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#080D1A] border border-white/[0.07] text-xs text-[#9BAAD0]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FDB827]" />
                <span>Buscando...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Formulario */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-[#0B1224] border-t border-white/[0.07] flex items-center gap-2 shrink-0"
          >
            <label htmlFor="nav-assistant-input" className="sr-only">
              Pregunta dónde encontrar algo en la app
            </label>
            <input
              ref={inputRef}
              id="nav-assistant-input"
              type="text"
              maxLength={240}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ej. ¿Dónde veo las pechofriadas?"
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#080D1A] border border-white/[0.1] focus:border-[#FDB827] focus:outline-none text-[13px] text-[#F4F7FC] placeholder:text-[#7F91BD]"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Enviar pregunta"
              className="p-2 rounded-lg bg-[#FDB827] text-[#080D1A] hover:bg-[#E5A31A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Botón flotante compacto */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Cerrar Guía RepubliCaraquistApp" : "Abrir Guía RepubliCaraquistApp"}
        aria-expanded={isOpen}
        className="h-11 px-3 sm:px-3.5 rounded-full bg-[#11192E] border border-[#FDB827]/50 hover:border-[#FDB827] text-[#F4F7FC] shadow-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
      >
        {isOpen ? (
          <X className="w-5 h-5 text-[#FDB827]" aria-hidden="true" />
        ) : (
          <MessageCircleQuestion
            className="w-5 h-5 text-[#FDB827]"
            aria-hidden="true"
          />
        )}
        <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
          {isOpen ? "Cerrar" : "¿Qué buscas?"}
        </span>
      </button>
    </div>
  );
}
