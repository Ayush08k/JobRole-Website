import crypto from "crypto";
import type { NextRequest } from "next/server";
import { getAdminSupabase } from "@/lib/admin-supabase";
import { SITE_URL } from "@/lib/config";

export const MIN_PASSWORD_LENGTH = 8;

/**
 * Constant-time string comparison to avoid timing side-channels.
 */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Extracts the most trustworthy client IP available behind Vercel/proxies.
 */
export function getTrustedClientIp(request: NextRequest): string {
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) return vercelIp.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return "unknown";
}

/**
 * Belt-and-suspenders CSRF check for cookie-authenticated state-changing routes.
 * Allows requests with no Origin header only from same-site non-browser clients (e.g., curl/cron).
 */
export function verifySameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHost = (
      request.headers.get("x-forwarded-host") ||
      request.headers.get("host") ||
      ""
    )
      .split(",")[0]
      .trim()
      .toLowerCase();
    if (requestHost && originHost === requestHost) return true;
    const configuredHost = new URL(SITE_URL).host.toLowerCase();
    return originHost === configuredHost;
  } catch {
    return false;
  }
}

/**
 * Validates modern password strength (min 8 chars, at least 1 letter and 1 number).
 */
export function validatePasswordStrength(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
  }
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return "Password must include at least one letter and one number.";
  }
  if (password.length > 128) {
    return "Password must be 128 characters or fewer.";
  }
  return null;
}

/**
 * Verifies magic bytes of uploaded image files so spoofed Content-Type payloads are rejected.
 */
export function isValidImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  switch (mime) {
    case "image/png":
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    case "image/jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case "image/gif": {
      const header = buf.subarray(0, 6).toString("ascii");
      return header === "GIF87a" || header === "GIF89a";
    }
    case "image/webp": {
      const riff = buf.subarray(0, 4).toString("ascii");
      const webp = buf.subarray(8, 12).toString("ascii");
      return riff === "RIFF" && webp === "WEBP";
    }
    default:
      return false;
  }
}

interface MemRateEntry {
  count: number;
  resetAt: number;
}

const globalForRl = globalThis as unknown as {
  __jobroleRateLimits?: Map<string, MemRateEntry>;
};
const memRateLimits =
  globalForRl.__jobroleRateLimits || new Map<string, MemRateEntry>();
if (!globalForRl.__jobroleRateLimits) {
  globalForRl.__jobroleRateLimits = memRateLimits;
}

/**
 * Shared server-side fixed-window rate limiter backed by PostgreSQL (public.login_attempts)
 * with in-memory fallback so limits survive across Vercel serverless invocations.
 */
export async function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const now = Date.now();
  const dbKey = `rl:${bucketKey}`;
  const admin = getAdminSupabase();

  if (admin) {
    try {
      const { data, error } = await admin
        .from("login_attempts")
        .select("attempts, locked_until, updated_at")
        .eq("key", dbKey)
        .maybeSingle();

      if (!error) {
        const updatedMs = data?.updated_at
          ? new Date(data.updated_at).getTime()
          : 0;
        const lockedMs = data?.locked_until
          ? new Date(data.locked_until).getTime()
          : 0;

        if (lockedMs && now < lockedMs) {
          return {
            allowed: false,
            retryAfterSeconds: Math.max(1, Math.ceil((lockedMs - now) / 1000)),
          };
        }

        const windowExpired = !updatedMs || now - updatedMs >= windowMs;
        const nextCount = windowExpired ? 1 : (data?.attempts || 0) + 1;
        const lockedUntil =
          nextCount > maxRequests
            ? new Date(now + Math.max(1000, windowMs - (now - updatedMs))).toISOString()
            : null;

        await admin.from("login_attempts").upsert(
          {
            key: dbKey,
            attempts: nextCount,
            locked_until: lockedUntil,
            updated_at: new Date(windowExpired ? now : updatedMs).toISOString(),
          },
          { onConflict: "key" }
        );

        if (nextCount > maxRequests) {
          const retryMs = windowExpired
            ? windowMs
            : Math.max(1000, windowMs - (now - updatedMs));
          return {
            allowed: false,
            retryAfterSeconds: Math.max(1, Math.ceil(retryMs / 1000)),
          };
        }
        return { allowed: true, retryAfterSeconds: 0 };
      }
    } catch {
      // Fall through to in-memory limiter
    }
  }

  const existing = memRateLimits.get(dbKey);
  if (!existing || now >= existing.resetAt) {
    memRateLimits.set(dbKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  existing.count += 1;
  memRateLimits.set(dbKey, existing);
  if (existing.count > maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Extracts a storage object path within the private "resumes" bucket from either
 * a raw path ("uid/file.pdf") or a legacy Supabase public/signed URL.
 */
export function extractResumeStoragePath(raw: string): string | null {
  const val = raw.trim();
  if (!val) return null;
  if (!val.includes("://")) {
    // Reject path traversal
    if (val.includes("..") || val.startsWith("/")) return null;
    return val;
  }
  try {
    const parsed = new URL(val);
    const markers = [
      "/storage/v1/object/public/resumes/",
      "/storage/v1/object/sign/resumes/",
      "/storage/v1/object/authenticated/resumes/",
    ];
    for (const marker of markers) {
      const idx = parsed.pathname.indexOf(marker);
      if (idx !== -1) {
        const extracted = decodeURIComponent(
          parsed.pathname.slice(idx + marker.length)
        );
        if (extracted.includes("..") || !extracted) return null;
        return extracted;
      }
    }
  } catch {
    return null;
  }
  return null;
}
