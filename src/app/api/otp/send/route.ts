import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  OTP_EXPIRY_MINUTES,
  OTP_RESEND_COOLDOWN_SECONDS,
  generateSixDigitOtp,
  hashOtp,
  isBrevoConfigured,
  memoryKey,
  memoryOtpStore,
} from "@/lib/otp-store";
import { isSupabaseConfigured, SITE_NAME, SITE_DOMAIN } from "@/lib/config";

function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey || !isSupabaseConfigured()) return null;
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const purpose =
      body?.purpose === "reset_password" ? "reset_password" : "register";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!isBrevoConfigured()) {
      return NextResponse.json(
        {
          error:
            "Brevo is not configured yet. Add BREVO_API_KEY and BREVO_SENDER_EMAIL to .env.local.",
        },
        { status: 500 }
      );
    }

    const now = Date.now();
    const key = memoryKey(email, purpose);
    const existingMem = memoryOtpStore.get(key);
    const cooldownSeconds =
      purpose === "reset_password" ? 60 : OTP_RESEND_COOLDOWN_SECONDS;
    if (
      existingMem &&
      now - existingMem.createdAt < cooldownSeconds * 1000
    ) {
      const wait = Math.ceil(
        (cooldownSeconds * 1000 - (now - existingMem.createdAt)) / 1000
      );
      return NextResponse.json(
        {
          error: `Please wait ${wait}s before requesting another OTP.`,
          retryAfterSeconds: wait,
        },
        { status: 429 }
      );
    }

    const otp = generateSixDigitOtp();
    const otpHash = hashOtp(email, otp, purpose);
    const expiresAtIso = new Date(
      now + OTP_EXPIRY_MINUTES * 60 * 1000
    ).toISOString();

    // Save hashed OTP in Supabase (if service role key is set)
    const adminSupabase = getAdminSupabase();
    if (adminSupabase) {
      // Remove previous unverified OTPs for this email+purpose
      await adminSupabase
        .from("email_otps")
        .delete()
        .eq("email", email)
        .eq("purpose", purpose);

      const { error: dbErr } = await adminSupabase.from("email_otps").insert({
        email,
        purpose,
        otp_hash: otpHash,
        expires_at: expiresAtIso,
        attempts: 0,
        verified: false,
      });

      if (dbErr) {
        console.error("email_otps insert error:", dbErr.message);
      }
    }

    // Always mirror in local memory store for seamless dev fallback
    memoryOtpStore.set(key, {
      email,
      purpose,
      otpHash,
      expiresAt: now + OTP_EXPIRY_MINUTES * 60 * 1000,
      createdAt: now,
      attempts: 0,
      verified: false,
    });

    // Send branded Email OTP via Brevo REST API
    const senderEmail = process.env.BREVO_SENDER_EMAIL!;
    const senderName = process.env.BREVO_SENDER_NAME || SITE_NAME;
    const subject =
      purpose === "reset_password"
        ? `Reset your ${SITE_NAME} password — OTP: ${otp}`
        : `Verify your ${SITE_NAME} email — OTP: ${otp}`;

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
        <h2 style="margin: 0 0 8px; color: #164081; font-size: 22px;">${SITE_NAME}</h2>
        <p style="margin: 0 0 20px; color: #64748b; font-size: 13px;">${SITE_DOMAIN}</p>
        <p style="margin: 0 0 16px; color: #1e293b; font-size: 15px;">
          ${
            purpose === "reset_password"
              ? "Use the verification code below to reset your password:"
              : "Use the verification code below to verify your email address and complete registration:"
          }
        </p>
        <div style="background: #f1f5f9; border: 1px dashed #2557a7; border-radius: 12px; padding: 18px; text-align: center; margin: 20px 0;">
          <span style="font-family: monospace; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #164081;">${otp}</span>
        </div>
        <p style="margin: 0 0 8px; color: #475569; font-size: 13px;">
          This OTP expires in <strong>${OTP_EXPIRY_MINUTES} minutes</strong>.
        </p>
        <p style="margin: 0; color: #94a3b8; font-size: 12px;">
          If you didn't request this code, you can safely ignore this email.
        </p>
      </div>
    `;

    const brevoRes = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": process.env.BREVO_API_KEY!,
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email }],
        subject,
        htmlContent,
      }),
    });

    if (!brevoRes.ok) {
      const errBody = await brevoRes.text();
      console.error("Brevo API error:", brevoRes.status, errBody);
      let detail = "";
      try {
        const parsed = JSON.parse(errBody);
        detail = parsed?.message ? ` (${parsed.message})` : "";
      } catch {
        detail = "";
      }
      return NextResponse.json(
        {
          error: `Brevo failed to send OTP${detail}. Check your API key and verified sender email.`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: `6-digit OTP sent to ${email}.`,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
    });
  } catch (err) {
    console.error("/api/otp/send error:", err);
    return NextResponse.json(
      { error: "Internal server error while sending OTP." },
      { status: 500 }
    );
  }
}
