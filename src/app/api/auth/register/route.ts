import { NextResponse, type NextRequest } from "next/server";
import { getAdminSupabase, getClientIp } from "@/lib/admin-supabase";
import { hashOtp, memoryKey, memoryOtpStore } from "@/lib/otp-store";
import {
  checkRateLimit,
  safeEqual,
  validatePasswordStrength,
  verifySameOrigin,
} from "@/lib/security";
import { isSupabaseConfigured } from "@/lib/config";
import type { UserRole } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Registration is temporarily unavailable." },
        { status: 503 }
      );
    }

    const ip = getClientIp(request);
    const rl = await checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: `Too many registration attempts. Please try again in ${rl.retryAfterSeconds}s.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const otp = String(body?.otp || "").trim();
    const password = String(body?.password || "");
    const role = String(body?.role || "") as UserRole;
    const fullName = String(body?.full_name || "").trim().slice(0, 120);
    const phone = String(body?.phone || "").trim().slice(0, 30);
    const location = String(body?.location || "").trim().slice(0, 120);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (role !== "seeker" && role !== "recruiter") {
      return NextResponse.json(
        { error: "Please choose Job Seeker or Recruiter." },
        { status: 400 }
      );
    }
    if (!fullName || !phone) {
      return NextResponse.json(
        { error: "Full name and phone number are required." },
        { status: 400 }
      );
    }
    if (!/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Please verify your email with the 6-digit OTP first." },
        { status: 400 }
      );
    }

    const pwError = validatePasswordStrength(password);
    if (pwError) {
      return NextResponse.json({ error: pwError }, { status: 400 });
    }

    const admin = getAdminSupabase();
    if (!admin) {
      return NextResponse.json(
        { error: "Registration service is temporarily unavailable." },
        { status: 500 }
      );
    }

    // 1. Strictly verify the registration OTP record in PostgreSQL (cannot be bypassed by client)
    const expectedHash = hashOtp(email, otp, "register");
    const { data: otpRecord, error: otpErr } = await admin
      .from("email_otps")
      .select("id, otp_hash, verified, expires_at")
      .eq("email", email)
      .eq("purpose", "register")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (
      otpErr ||
      !otpRecord ||
      !otpRecord.verified ||
      !safeEqual(String(otpRecord.otp_hash || ""), expectedHash) ||
      new Date(otpRecord.expires_at).getTime() < Date.now()
    ) {
      return NextResponse.json(
        { error: "Email verification expired or invalid. Please verify OTP again." },
        { status: 400 }
      );
    }

    const isRecruiter = role === "recruiter";
    const metadata = isRecruiter
      ? {
          full_name: fullName,
          phone,
          location,
          role: "recruiter",
          company_name: String(body?.company_name || "").trim().slice(0, 160),
          recruiter_designation: String(body?.recruiter_designation || "")
            .trim()
            .slice(0, 120),
          company_size: String(body?.company_size || "").trim().slice(0, 40),
          company_industry: String(body?.company_industry || "")
            .trim()
            .slice(0, 80),
          company_website: String(body?.company_website || "")
            .trim()
            .slice(0, 240),
        }
      : {
          full_name: fullName,
          phone,
          location,
          role: "seeker",
          work_status:
            body?.work_status === "Experienced" ? "Experienced" : "Fresher",
          experience_years: Math.max(
            0,
            Math.min(50, Number(body?.experience_years) || 0)
          ),
          target_role: String(body?.target_role || "").trim().slice(0, 120),
          highest_education: String(body?.highest_education || "")
            .trim()
            .slice(0, 60),
        };

    // 2. Create confirmed Auth user strictly on the server
    const { data: created, error: createErr } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: metadata,
      });

    if (createErr || !created?.user) {
      const msg = (createErr?.message || "").toLowerCase();
      if (msg.includes("already") || msg.includes("registered")) {
        return NextResponse.json(
          { error: "An account with this email already exists. Please log in." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "Unable to create account right now. Please try again." },
        { status: 400 }
      );
    }

    // 3. Upsert profile strictly forcing non-privileged flags (is_admin = false, is_verified_recruiter = false)
    const { error: profErr } = await admin.from("profiles").upsert(
      {
        id: created.user.id,
        email,
        ...metadata,
        email_verified: true,
        email_verified_at: new Date().toISOString(),
        is_admin: false,
        is_verified_recruiter: false,
      },
      { onConflict: "id" }
    );

    if (profErr) {
      console.error("/api/auth/register profile error:", profErr.message);
      await admin.auth.admin.deleteUser(created.user.id);
      return NextResponse.json(
        { error: "Unable to initialize profile. Please try again." },
        { status: 500 }
      );
    }

    // 4. Consume OTP so it can never be replayed
    await admin
      .from("email_otps")
      .delete()
      .eq("email", email)
      .eq("purpose", "register");
    memoryOtpStore.delete(memoryKey(email, "register"));

    return NextResponse.json({
      ok: true,
      userId: created.user.id,
      role,
    });
  } catch (err) {
    console.error("/api/auth/register error:", err);
    return NextResponse.json(
      { error: "Unable to complete registration right now." },
      { status: 500 }
    );
  }
}
