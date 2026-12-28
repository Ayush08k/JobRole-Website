import { NextResponse, type NextRequest } from "next/server";
import { getAdminSupabase, getClientIp } from "@/lib/admin-supabase";
import { checkRateLimit, safeEqual } from "@/lib/security";
import {
  OTP_MAX_ATTEMPTS,
  hashOtp,
  memoryKey,
  memoryOtpStore,
} from "@/lib/otp-store";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const otp = String(body?.otp || "").trim();
    const purpose =
      body?.purpose === "reset_password" ? "reset_password" : "register";

    if (!email || !/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Please enter a valid email and 6-digit OTP." },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);
    const ipRl = await checkRateLimit(`otp_verify:${ip}`, 15, 15 * 60 * 1000);
    if (!ipRl.allowed) {
      return NextResponse.json(
        { error: `Too many verification attempts. Please wait ${ipRl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const expectedHash = hashOtp(email, otp, purpose);
    const adminSupabase = getAdminSupabase();

    // Check Supabase DB first when service role is configured
    if (adminSupabase) {
      const { data: record, error } = await adminSupabase
        .from("email_otps")
        .select("*")
        .eq("email", email)
        .eq("purpose", purpose)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!error && record) {
        if (record.verified) {
          return NextResponse.json({ verified: true, message: "Email already verified." });
        }
        if (new Date(record.expires_at).getTime() < Date.now()) {
          return NextResponse.json(
            { error: "OTP has expired. Please request a new one." },
            { status: 400 }
          );
        }
        if ((record.attempts || 0) >= OTP_MAX_ATTEMPTS) {
          return NextResponse.json(
            { error: "Too many wrong attempts. Please request a new OTP." },
            { status: 429 }
          );
        }

        if (!safeEqual(String(record.otp_hash || ""), expectedHash)) {
          await adminSupabase
            .from("email_otps")
            .update({ attempts: (record.attempts || 0) + 1 })
            .eq("id", record.id);
          return NextResponse.json(
            { error: "Invalid OTP code. Please try again." },
            { status: 400 }
          );
        }

        await adminSupabase
          .from("email_otps")
          .update({
            verified: true,
            verified_at: new Date().toISOString(),
          })
          .eq("id", record.id);

        return NextResponse.json({
          verified: true,
          message: "Email verified successfully!",
        });
      }
    }

    // Fallback: verify from in-memory store
    const key = memoryKey(email, purpose);
    const mem = memoryOtpStore.get(key);
    if (!mem) {
      return NextResponse.json(
        { error: "No OTP found for this email. Click Send OTP first." },
        { status: 400 }
      );
    }
    if (Date.now() > mem.expiresAt) {
      memoryOtpStore.delete(key);
      return NextResponse.json(
        { error: "OTP has expired. Please request a new one." },
        { status: 400 }
      );
    }
    if (mem.attempts >= OTP_MAX_ATTEMPTS) {
      return NextResponse.json(
        { error: "Too many wrong attempts. Please request a new OTP." },
        { status: 429 }
      );
    }
    if (!safeEqual(mem.otpHash, expectedHash)) {
      mem.attempts += 1;
      memoryOtpStore.set(key, mem);
      return NextResponse.json(
        { error: "Invalid OTP code. Please try again." },
        { status: 400 }
      );
    }

    mem.verified = true;
    memoryOtpStore.set(key, mem);

    return NextResponse.json({
      verified: true,
      message: "Email verified successfully!",
    });
  } catch (err) {
    console.error("/api/otp/verify error:", err);
    return NextResponse.json(
      { error: "Internal server error while verifying OTP." },
      { status: 500 }
    );
  }
}
