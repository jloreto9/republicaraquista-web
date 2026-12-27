"use client";

import React, { useState } from "react";
import { Award, Briefcase, Shield, User } from "lucide-react";
import { LEONES_COACHING_STAFF } from "@/data/roster-data";

function StaffAvatar({
  photoUrl,
  name,
  className,
  fallback,
  size,
}: {
  photoUrl?: string;
  name: string;
  className: string;
  fallback: React.ReactNode;
  size: number;
}) {
  const [failed, setFailed] = useState(false);
  if (!photoUrl || photoUrl.includes("no_picture") || failed) {
    return <>{fallback}</>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photoUrl}
      alt={name}
      width={size}
      height={size}
      className={`${className} bg-white`}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export function StaffTab() {
  const manager = LEONES_COACHING_STAFF.find((s) => s.category === "manager");
  const coaches = LEONES_COACHING_STAFF.filter((s) => s.category === "coach");
  const directivaYApoyo = LEONES_COACHING_STAFF.filter(
    (s) => s.category === "directiva" || s.category === "apoyo"
  );

  return (
    <div className="space-y-6">
      {/* ── Mánager Principal (Tarjeta Hero) ── */}
      {manager && (
        <div className="p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] border-l-4 border-l-[#FDB827] flex flex-col md:flex-row items-center gap-5">
          <div className="relative w-20 h-20 rounded-md overflow-hidden bg-[#121D3A] border border-[#FDB827]/60 shrink-0 flex items-center justify-center">
            <StaffAvatar
              photoUrl={manager.photoUrl}
              name={manager.name}
              size={80}
              className="w-full h-full object-cover object-top"
              fallback={<User className="w-10 h-10 text-[#FDB827]" />}
            />
            {manager.number && (
              <span className="absolute bottom-1 right-1 px-1.5 py-0.2 rounded bg-[#070B19] text-[10px] tabular-data font-bold text-[#FDB827] border border-[#FDB827]/40">
                #{manager.number}
              </span>
            )}
          </div>

          <div className="flex-1 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <h3 className="font-display text-2xl font-bold tracking-wide text-[#F4F7FC]">{manager.name}</h3>
              <span className="px-2 py-0.5 rounded bg-[#FDB827] text-[#070B19] text-xs font-bold">
                {manager.role}
              </span>
            </div>
            <p className="text-xs text-[#9BAAD0] mt-1.5 leading-relaxed max-w-3xl">
              {manager.bio}
            </p>
          </div>
        </div>
      )}

      {/* ── Cuerpo Técnico de Coaches ── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Shield className="w-4 h-4 text-[#FDB827]" />
          <h4 className="font-display text-base font-bold tracking-wide text-[#F4F7FC]">
            Cuerpo de Coaches Oficial (LVBP 2026-2027)
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {coaches.map((staff) => (
            <div
              key={staff.name}
              className="p-3.5 rounded-md bg-[#0D152B] border border-[#1D2B4E] hover:border-[#2A3D6B] transition-colors flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {staff.number && (
                      <span className="tabular-data text-xs font-bold text-[#FDB827]">
                        #{staff.number}
                      </span>
                    )}
                    <h5 className="font-bold text-sm text-[#F4F7FC] truncate">
                      {staff.name}
                    </h5>
                  </div>
                  <span className="text-xs font-semibold text-[#FDB827]/90 mt-0.5 block">
                    {staff.role}
                  </span>
                </div>

                <div className="w-10 h-10 rounded-md overflow-hidden bg-[#070B19] border border-[#1D2B4E] flex items-center justify-center shrink-0 text-[#9BAAD0]">
                  <StaffAvatar
                    photoUrl={staff.photoUrl}
                    name={staff.name}
                    size={40}
                    className="w-full h-full object-cover object-top"
                    fallback={<User className="w-5 h-5 text-[#9BAAD0]" />}
                  />
                </div>
              </div>

              {staff.bio && (
                <p className="text-xs text-[#9BAAD0] mt-2.5 leading-relaxed">
                  {staff.bio}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Gerencia Deportiva y Personal de Apoyo ── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Briefcase className="w-4 h-4 text-sky-400" />
          <h4 className="font-display text-base font-bold tracking-wide text-[#F4F7FC]">
            Gerencia Deportiva y Apoyo Técnico
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {directivaYApoyo.map((staff) => (
            <div
              key={staff.name}
              className="p-3.5 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h5 className="font-bold text-sm text-[#F4F7FC]">{staff.name}</h5>
                  <span className="text-xs font-medium text-sky-400 mt-0.5 block">
                    {staff.role}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-md overflow-hidden bg-[#070B19] border border-[#1D2B4E] flex items-center justify-center shrink-0 text-[#9BAAD0]">
                  <StaffAvatar
                    photoUrl={staff.photoUrl}
                    name={staff.name}
                    size={40}
                    className="w-full h-full object-cover object-top"
                    fallback={<Award className="w-4 h-4" />}
                  />
                </div>
              </div>

              {staff.bio && (
                <p className="text-xs text-[#9BAAD0] mt-2 leading-relaxed">
                  {staff.bio}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
