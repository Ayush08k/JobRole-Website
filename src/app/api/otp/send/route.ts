import { NextResponse, type NextRequest } from "next/server";
import { getAdminSupabase, getClientIp } from "@/lib/admin-supabase";
import { checkRateLimit } from "@/lib/security";
import {
  OTP_EXPIRY_MINUTES,
  OTP_RESEND_COOLDOWN_SECONDS,
  generateSixDigitOtp,
  hashOtp,
  isBrevoConfigured,
  memoryKey,
  memoryOtpStore,
} from "@/lib/otp-store";
import { SITE_NAME, SITE_DOMAIN } from "@/lib/config";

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
            "Email verification service is temporarily unavailable. Please try again later.",
        },
        { status: 500 }
      );
    }

    const now = Date.now();
    const ip = getClientIp(request);
    const ipRl = await checkRateLimit(`otp_send:${ip}`, 6, 15 * 60 * 1000);
    if (!ipRl.allowed) {
      return NextResponse.json(
        {
          error: `Too many OTP requests from this network. Please wait ${ipRl.retryAfterSeconds}s.`,
          retryAfterSeconds: ipRl.retryAfterSeconds,
        },
        { status: 429 }
      );
    }

    const key = memoryKey(email, purpose);
    const cooldownSeconds =
      purpose === "reset_password" ? 60 : OTP_RESEND_COOLDOWN_SECONDS;
    const adminSupabase = getAdminSupabase();

    // Check database cooldown first (reliable across Vercel serverless instances)
    if (adminSupabase) {
      const { data: latestOtp } = await adminSupabase
        .from("email_otps")
        .select("created_at")
        .eq("email", email)
        .eq("purpose", purpose)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestOtp?.created_at) {
        const elapsedMs = now - new Date(latestOtp.created_at).getTime();
        if (elapsedMs < cooldownSeconds * 1000) {
          const wait = Math.ceil((cooldownSeconds * 1000 - elapsedMs) / 1000);
          return NextResponse.json(
            {
              error: `Please wait ${wait}s before requesting another OTP.`,
              retryAfterSeconds: wait,
            },
            { status: 429 }
          );
        }
      }
    }

    const existingMem = memoryOtpStore.get(key);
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
        if (process.env.NODE_ENV === "production") {
          return NextResponse.json(
            { error: "Verification service is temporarily unavailable." },
            { status: 500 }
          );
        }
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
      console.error("Email API error:", brevoRes.status, errBody);
      return NextResponse.json(
        {
          error: `Could not send verification email right now. Please try again shortly.`,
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
