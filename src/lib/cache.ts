/**
 * Lightweight client-side cache & cookie helpers for instant revisits
 * (previously viewed jobs, candidate summaries, and recruiter "Viewed" badges).
 */

const MEMORY_CACHE = new Map<string, { data: unknown; ts: number }>();
const DEFAULT_TTL_MS = 1000 * 60 * 60; // 1 hour (reduced for PII hygiene)
const VIEWED_CANDIDATES_COOKIE = "jobrole_viewed_candidates";

export function setCache<T>(key: string, data: T): void {
  const entry = { data, ts: Date.now() };
  MEMORY_CACHE.set(key, entry);
  if (typeof window !== "undefined") {
    try {
      // Do not persist raw email/phone PII inside long-lived browser localStorage
      const safeData = sanitizeCacheEntry(data);
      window.localStorage.setItem(
        `jr_cache_${key}`,
        JSON.stringify({ data: safeData, ts: entry.ts })
      );
    } catch {
      // ignore quota errors
    }
  }
}

function sanitizeCacheEntry<T>(data: T): T {
  if (!data || typeof data !== "object") return data;
  const copy = { ...(data as Record<string, unknown>) };
  if (copy.seeker && typeof copy.seeker === "object") {
    const seekerCopy = { ...(copy.seeker as Record<string, unknown>) };
    delete seekerCopy.email;
    delete seekerCopy.phone;
    copy.seeker = seekerCopy;
  }
  return copy as T;
}

export function getCache<T>(key: string, maxAgeMs = DEFAULT_TTL_MS): T | null {
  const mem = MEMORY_CACHE.get(key);
  if (mem && Date.now() - mem.ts < maxAgeMs) {
    return mem.data as T;
  }
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(`jr_cache_${key}`);
      if (raw) {
        const parsed = JSON.parse(raw) as { data: T; ts: number };
        if (parsed && Date.now() - parsed.ts < maxAgeMs) {
          MEMORY_CACHE.set(key, parsed);
          return parsed.data;
        }
      }
    } catch {
      // ignore malformed cache
    }
  }
  return null;
}

export function getViewedCandidatesFromCookie(): Set<string> {
  if (typeof document === "undefined") return new Set();
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${VIEWED_CANDIDATES_COOKIE}=`));
  if (!match) return new Set();
  try {
    const decoded = decodeURIComponent(match.split("=")[1] || "");
    const arr = JSON.parse(decoded);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

export function markCandidateViewedCookie(candidateKey: string): Set<string> {
  const set = getViewedCandidatesFromCookie();
  set.add(candidateKey);
  if (typeof document !== "undefined") {
    const serialized = encodeURIComponent(
      JSON.stringify(Array.from(set).slice(-200))
    );
    const secureFlag =
      typeof window !== "undefined" && window.location.protocol === "https:"
        ? "; Secure"
        : "";
    // 30-day cookie so "Viewed" persists across sessions for recruiters
    document.cookie = `${VIEWED_CANDIDATES_COOKIE}=${serialized}; path=/; max-age=${
      60 * 60 * 24 * 30
    }; SameSite=Lax${secureFlag}`;
  }
  return set;
}

/**
 * Purges all cached application data & viewed cookies on sign-out
 * so shared devices never retain a previous user's cached records.
 */
export function clearAppCache(): void {
  MEMORY_CACHE.clear();
  if (typeof window !== "undefined") {
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith("jr_cache_")) toRemove.push(k);
      }
      toRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // ignore storage errors
    }
  }
  if (typeof document !== "undefined") {
    const secureFlag =
      typeof window !== "undefined" && window.location.protocol === "https:"
        ? "; Secure"
        : "";
    document.cookie = `${VIEWED_CANDIDATES_COOKIE}=; path=/; max-age=0; SameSite=Lax${secureFlag}`;
  }
}
