import { getAdminSupabase } from "@/lib/admin-supabase";

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOGIN_LOCKOUT_MS = 10 * 60 * 1000; // 10 minutes

interface MemoryAttempt {
  attempts: number;
  lockedUntil: number;
  updatedAt: number;
}

const globalForAttempts = globalThis as unknown as {
  __jobroleLoginAttempts?: Map<string, MemoryAttempt>;
};

const memoryAttempts =
  globalForAttempts.__jobroleLoginAttempts || new Map<string, MemoryAttempt>();

if (!globalForAttempts.__jobroleLoginAttempts) {
  globalForAttempts.__jobroleLoginAttempts = memoryAttempts;
}

function buildKeys(email: string, ip: string): string[] {
  const keys: string[] = [];
  const normEmail = email.trim().toLowerCase();
  if (normEmail) keys.push(`email:${normEmail}`);
  if (ip && ip !== "unknown") keys.push(`ip:${ip}`);
  return keys;
}

export interface GuardResult {
  locked: boolean;
  remainingSeconds: number;
  attemptsLeft: number;
}

async function getRecord(key: string): Promise<MemoryAttempt | null> {
  const admin = getAdminSupabase();
  if (admin) {
    const { data, error } = await admin
      .from("login_attempts")
      .select("attempts, locked_until, updated_at")
      .eq("key", key)
      .maybeSingle();

    if (!error && data) {
      return {
        attempts: data.attempts || 0,
        lockedUntil: data.locked_until
          ? new Date(data.locked_until).getTime()
          : 0,
        updatedAt: data.updated_at ? new Date(data.updated_at).getTime() : 0,
      };
    }
  }
  return memoryAttempts.get(key) || null;
}

async function saveRecord(key: string, record: MemoryAttempt): Promise<void> {
  memoryAttempts.set(key, record);
  const admin = getAdminSupabase();
  if (admin) {
    await admin.from("login_attempts").upsert(
      {
        key,
        attempts: record.attempts,
        locked_until:
          record.lockedUntil > 0
            ? new Date(record.lockedUntil).toISOString()
            : null,
        updated_at: new Date(record.updatedAt).toISOString(),
      },
      { onConflict: "key" }
    );
  }
}

export async function clearLoginAttempts(
  email: string,
  ip = ""
): Promise<void> {
  const keys = buildKeys(email, ip);
  for (const key of keys) {
    memoryAttempts.delete(key);
  }
  const admin = getAdminSupabase();
  if (admin && keys.length > 0) {
    await admin.from("login_attempts").delete().in("key", keys);
  }
}

export async function checkLoginLockout(
  email: string,
  ip: string
): Promise<GuardResult> {
  const now = Date.now();
  const keys = buildKeys(email, ip);
  let maxRemainingMs = 0;
  let maxAttempts = 0;

  for (const key of keys) {
    const rec = await getRecord(key);
    if (!rec) continue;
    if (rec.lockedUntil && now < rec.lockedUntil) {
      maxRemainingMs = Math.max(maxRemainingMs, rec.lockedUntil - now);
    } else if (rec.lockedUntil && now >= rec.lockedUntil) {
      // Lockout expired — reset automatically
      await saveRecord(key, { attempts: 0, lockedUntil: 0, updatedAt: now });
    } else {
      maxAttempts = Math.max(maxAttempts, rec.attempts);
    }
  }

  if (maxRemainingMs > 0) {
    return {
      locked: true,
      remainingSeconds: Math.ceil(maxRemainingMs / 1000),
      attemptsLeft: 0,
    };
  }

  return {
    locked: false,
    remainingSeconds: 0,
    attemptsLeft: Math.max(0, MAX_LOGIN_ATTEMPTS - maxAttempts),
  };
}

export async function recordFailedLoginAttempt(
  email: string,
  ip: string
): Promise<GuardResult> {
  const now = Date.now();
  const keys = buildKeys(email, ip);
  let locked = false;
  let maxRemainingMs = 0;
  let maxAttempts = 0;

  for (const key of keys) {
    const existing = await getRecord(key);
    const expired =
      existing?.lockedUntil && now >= existing.lockedUntil;
    const prevAttempts = expired ? 0 : existing?.attempts || 0;
    const nextAttempts = prevAttempts + 1;

    if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
      const lockedUntil = now + LOGIN_LOCKOUT_MS;
      await saveRecord(key, {
        attempts: nextAttempts,
        lockedUntil,
        updatedAt: now,
      });
      locked = true;
      maxRemainingMs = Math.max(maxRemainingMs, LOGIN_LOCKOUT_MS);
      maxAttempts = Math.max(maxAttempts, nextAttempts);
    } else {
      await saveRecord(key, {
        attempts: nextAttempts,
        lockedUntil: 0,
        updatedAt: now,
      });
      maxAttempts = Math.max(maxAttempts, nextAttempts);
    }
  }

  return {
    locked,
    remainingSeconds: locked ? Math.ceil(maxRemainingMs / 1000) : 0,
    attemptsLeft: locked ? 0 : Math.max(0, MAX_LOGIN_ATTEMPTS - maxAttempts),
  };
}
