import crypto from "crypto";

export const OTP_EXPIRY_MINUTES = 10;
export const OTP_RESEND_COOLDOWN_SECONDS = 60; // 1 minute cooldown
export const OTP_MAX_ATTEMPTS = 5;

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 999999));
}

export function hashOtp(email: string, otp: string, purpose: string): string {
  const isProd = process.env.NODE_ENV === "production";
  const secret =
    process.env.OTP_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    (isProd ? "" : "jobrole-dev-only-otp-secret");
  if (!secret) {
    throw new Error("OTP_SECRET must be set in production.");
  }
  return crypto
    .createHmac("sha256", secret)
    .update(`${email.trim().toLowerCase()}:${purpose}:${otp.trim()}`)
    .digest("hex");
}

export function isBrevoConfigured(): boolean {
  const key = process.env.BREVO_API_KEY;
  const sender = process.env.BREVO_SENDER_EMAIL;
  return Boolean(
    key &&
      sender &&
      !key.includes("your-brevo-api-key") &&
      sender.includes("@")
  );
}

// In-memory store used ONLY as a local fallback when Supabase service role / table isn't ready yet
export interface MemoryOtpRecord {
  email: string;
  purpose: string;
  otpHash: string;
  expiresAt: number;
  createdAt: number;
  attempts: number;
  verified: boolean;
}

const globalForOtp = globalThis as unknown as {
  __jobroleOtpStore?: Map<string, MemoryOtpRecord>;
};

export const memoryOtpStore =
  globalForOtp.__jobroleOtpStore || new Map<string, MemoryOtpRecord>();

if (!globalForOtp.__jobroleOtpStore) {
  globalForOtp.__jobroleOtpStore = memoryOtpStore;
}

export function memoryKey(email: string, purpose: string): string {
  return `${email.trim().toLowerCase()}::${purpose}`;
}
