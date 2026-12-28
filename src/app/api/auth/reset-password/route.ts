import { NextResponse, type NextRequest } from "next/server";
import { getAdminSupabase, getClientIp } from "@/lib/admin-supabase";
import { hashOtp, memoryKey, memoryOtpStore } from "@/lib/otp-store";
import { clearLoginAttempts } from "@/lib/login-guard";
import {
  checkRateLimit,
  safeEqual,
  validatePasswordStrength,
} from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const otp = String(body?.otp || "").trim();
    const newPassword = String(body?.newPassword || "");

    if (!email || !/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Valid email and verified 6-digit OTP are required." },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);
    const rl = await checkRateLimit(`reset_pw:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many reset attempts. Please wait ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const pwError = validatePasswordStrength(newPassword);
    if (pwError) {
      return NextResponse.json({ error: pwError }, { status: 400 });
    }

    const expectedHash = hashOtp(email, otp, "reset_password");
    const admin = getAdminSupabase();

    if (!admin) {
      return NextResponse.json(
        {
          error:
            "Password reset service is temporarily unavailable. Please try again later.",
        },
        { status: 500 }
      );
    }

    // 1. Confirm the OTP hash exists, was verified, and has not expired
    const { data: otpRecord, error: otpErr } = await admin
      .from("email_otps")
      .select("*")
      .eq("email", email)
      .eq("purpose", "reset_password")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (otpErr || !otpRecord) {
      // Check memory fallback only when DB row is missing
      const mem = memoryOtpStore.get(memoryKey(email, "reset_password"));
      if (
        !mem ||
        !mem.verified ||
        !safeEqual(mem.otpHash, expectedHash) ||
        Date.now() > mem.expiresAt
      ) {
        return NextResponse.json(
          { error: "OTP verification expired or invalid. Please restart." },
          { status: 400 }
        );
      }
    } else {
      if (!otpRecord.verified || !safeEqual(String(otpRecord.otp_hash || ""), expectedHash)) {
        return NextResponse.json(
          { error: "Please verify your 6-digit OTP before resetting password." },
          { status: 400 }
        );
      }
      if (new Date(otpRecord.expires_at).getTime() < Date.now()) {
        return NextResponse.json(
          { error: "OTP has expired. Please request a new one." },
          { status: 400 }
        );
      }
    }

    // 2. Find the user ID by email (fast lookup via public.profiles first)
    let userId: string | null = null;
    const { data: profile } = await admin
      .from("profiles")
      .select("id")
      .ilike("email", email)
      .maybeSingle();

    if (profile?.id) {
      userId = profile.id;
    } else {
      let page = 1;
      while (!userId && page <= 10) {
        const { data: listData } = await admin.auth.admin.listUsers({
          page,
          perPage: 1000,
        });
        const users = listData?.users || [];
        const matched = users.find((u) => (u.email || "").toLowerCase() === email);
        if (matched) userId = matched.id;
        if (users.length < 1000) break;
        page += 1;
      }
    }

    if (!userId) {
      return NextResponse.json(
        { error: "Unable to complete password reset. Please verify your email and try again." },
        { status: 400 }
      );
    }

    // 3. Update password in Supabase Auth via Admin API
    const { error: updateErr } = await admin.auth.admin.updateUserById(userId, {
      password: newPassword,
    });

    if (updateErr) {
      console.error("/api/auth/reset-password update error:", updateErr.message);
      return NextResponse.json(
        { error: "Could not update your password. Please try again." },
        { status: 500 }
      );
    }

    // 4. Consume/invalidate the used OTP so it can never be replayed
    await admin
      .from("email_otps")
      .delete()
      .eq("email", email)
      .eq("purpose", "reset_password");
    memoryOtpStore.delete(memoryKey(email, "reset_password"));

    // 5. Clear any active login lockout for this email + IP
    await clearLoginAttempts(email, getClientIp(request));

    return NextResponse.json({
      ok: true,
      message: "Password updated successfully.",
    });
  } catch (err) {
    console.error("/api/auth/reset-password error:", err);
    return NextResponse.json(
      { error: "Internal server error while resetting password." },
      { status: 500 }
    );
  }
}
