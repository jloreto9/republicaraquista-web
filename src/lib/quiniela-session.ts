import { createHash, randomUUID } from "node:crypto";

export const QUINIELA_COOKIE_NAME = "rc_quiniela_token";
export const QUINIELA_COOKIE_MAX_AGE_SECONDS = 180 * 24 * 60 * 60; // 180 días

const MAX_RATE_LIMIT_KEYS = 5_000;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function generateDeviceToken(): string {
  return randomUUID();
}

export function hashDeviceToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function buildSessionCookieOptions(token: string, isProd: boolean) {
  return {
    name: QUINIELA_COOKIE_NAME,
    value: token,
    httpOnly: true as const,
    secure: isProd,
    sameSite: "lax" as const,
    path: "/" as const,
    maxAge: QUINIELA_COOKIE_MAX_AGE_SECONDS,
  };
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  nowMs: number = Date.now()
): boolean {
  if (rateLimitStore.size > MAX_RATE_LIMIT_KEYS) {
    for (const [k, entry] of rateLimitStore.entries()) {
      if (entry.resetAt <= nowMs) {
        rateLimitStore.delete(k);
      }
    }
  }

  const existing = rateLimitStore.get(key);
  if (!existing || existing.resetAt <= nowMs) {
    rateLimitStore.set(key, { count: 1, resetAt: nowMs + windowMs });
    return true;
  }

  if (existing.count >= maxRequests) {
    return false;
  }

  existing.count += 1;
  return true;
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}
