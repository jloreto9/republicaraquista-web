"use client";

import { useState } from "react";
import Image from "next/image";
import { NotiCuevaPost } from "@/types/noticueva";
import { Calendar, User, ChevronDown, ChevronUp, Share2, Check } from "lucide-react";
import { FormattedContent } from "./formatted-content";

interface NotiCuevaCardProps {
  post: NotiCuevaPost;
}

export function NotiCuevaCard({ post }: NotiCuevaCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  // Portada: foto del post o logo oficial de República Caraquista
  const coverImage = post.imageUrl?.trim() || "/assets/logo.png";
  const isDefaultLogo = coverImage === "/assets/logo.png" || coverImage.includes("logo.png");

  // Formatear fecha en español
  const formattedDate = new Date(post.createdAt).toLocaleDateString("es-VE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const isLong = post.content.length > 280;
  const displayContent = !expanded && isLong ? `${post.content.slice(0, 280)}...` : post.content;

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: post.title,
        text: `${post.title} - NotiCueva por Gilberto Méndez`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`${post.title}\n${window.location.href}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article className="rounded-md bg-[#0D152B] border border-[#1D2B4E] hover:border-[#2A3D6B] transition-colors p-5 space-y-4 flex flex-col justify-between">
      {/* Cabecera del Post: Autor, Fecha y Share */}
      <div className="flex items-center justify-between border-b border-[#1D2B4E] pb-3">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-full bg-[#121D3A] border border-[#FDB827]/50 flex items-center justify-center font-display text-xs font-bold text-[#FDB827] shrink-0">
            GM
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#F4F7FC]">
                {post.author}
              </span>
              <span className="text-[11px] text-[#FDB827] bg-[#FDB827]/10 px-1.5 py-0.2 rounded border border-[#FDB827]/30 font-semibold">
                NotiCueva
              </span>
            </div>
            <div className="flex items-center space-x-1 text-xs text-[#9BAAD0]">
              <Calendar className="w-3 h-3 text-[#7F91BD]" />
              <span>{formattedDate}</span>
            </div>
          </div>
        </div>

        <button
          onClick={handleShare}
          title="Compartir nota"
          aria-label="Compartir nota"
          className="p-1.5 rounded-md bg-[#070B19] hover:bg-[#121D3A] border border-[#1D2B4E] text-[#9BAAD0] hover:text-[#FDB827] transition-colors cursor-pointer"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Share2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Portada: foto del post o logo oficial de República Caraquista */}
      <div className="relative w-full rounded-md overflow-hidden border border-[#1D2B4E] group">
        {isDefaultLogo ? (
          <div className="relative w-full h-40 sm:h-48 bg-[#121D3A] flex items-center justify-center p-4">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
              <Image
                src="/assets/logo.png"
                alt="República Caraquista"
                fill
                className="object-contain"
                unoptimized
              />
            </div>
            <div className="absolute bottom-2.5 right-3 px-2 py-0.5 rounded bg-[#070B19] border border-[#2A3D6B] text-[11px] text-[#FDB827] font-medium">
              República Caraquista
            </div>
          </div>
        ) : (
          <div className="relative w-full h-48 sm:h-56 bg-[#070B19]">
            <Image
              src={coverImage}
              alt={post.title}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              unoptimized
            />
          </div>
        )}
      </div>

      {/* Título y Contenido */}
      <div className="space-y-2.5 flex-1">
        <h2 className="font-display text-lg sm:text-xl font-bold text-[#F4F7FC] leading-snug tracking-wide">
          {post.title}
        </h2>
        <div className="font-sans">
          <FormattedContent content={displayContent} />
        </div>
      </div>

      {/* Botón expandir si es largo */}
      {isLong && (
        <div className="pt-2 border-t border-[#1D2B4E] flex justify-end">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center space-x-1 text-xs font-bold text-[#FDB827] hover:text-[#E5A31A] transition-colors cursor-pointer"
          >
            <span>{expanded ? "Leer menos" : "Leer nota completa"}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      )}
    </article>
  );
}
