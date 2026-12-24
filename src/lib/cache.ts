/**
 * Lightweight client-side cache & cookie helpers for instant revisits
 * (previously viewed jobs, candidate profiles, and recruiter "Viewed" badges).
 */

const MEMORY_CACHE = new Map<string, { data: unknown; ts: number }>();
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const VIEWED_CANDIDATES_COOKIE = "jobrole_viewed_candidates";

export function setCache<T>(key: string, data: T): void {
  const entry = { data, ts: Date.now() };
  MEMORY_CACHE.set(key, entry);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(`jr_cache_${key}`, JSON.stringify(entry));
    } catch {
      // ignore quota errors
    }
  }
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
    // 30-day cookie so "Viewed" persists across sessions for recruiters
    document.cookie = `${VIEWED_CANDIDATES_COOKIE}=${serialized}; path=/; max-age=${
      60 * 60 * 24 * 30
    }; SameSite=Lax`;
  }
  return set;
}
