import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminSupabase, getClientIp } from "@/lib/admin-supabase";
import {
  checkLoginLockout,
  clearLoginAttempts,
  recordFailedLoginAttempt,
} from "@/lib/login-guard";
import { isSupabaseConfigured } from "@/lib/config";
import { verifySameOrigin } from "@/lib/security";
import type { UserRole } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Login service is temporarily unavailable." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    const selectedRole = String(body?.role || "") as UserRole;
    const redirectPath = String(body?.redirect || "").trim();
    const ip = getClientIp(request);

    if (!email || !email.includes("@") || !password) {
      return NextResponse.json(
        { error: "Please enter a valid email address and password." },
        { status: 400 }
      );
    }

    if (selectedRole !== "seeker" && selectedRole !== "recruiter") {
      return NextResponse.json(
        { error: "Please select Job Seeker or Recruiter to log in." },
        { status: 400 }
      );
    }

    // 1. Strict server-side brute-force lockout check (email + IP)
    const lockout = await checkLoginLockout(email, ip);
    if (lockout.locked && lockout.remainingSeconds > 0) {
      const mins = Math.floor(lockout.remainingSeconds / 60);
      const secs = lockout.remainingSeconds % 60;
      return NextResponse.json(
        {
          locked: true,
          remainingSeconds: lockout.remainingSeconds,
          error: `Too many incorrect passwords. Please wait ${mins}m ${String(secs).padStart(2, "0")}s before trying again.`,
        },
        { status: 429 }
      );
    }

    // 2. Verify credentials directly on the backend
    const supabase = await createClient();
    const { data, error: signInError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (signInError || !data.user) {
      const guard = await recordFailedLoginAttempt(email, ip);
      return NextResponse.json(
        {
          locked: guard.locked,
          remainingSeconds: guard.remainingSeconds,
          attemptsLeft: guard.attemptsLeft,
          error: guard.locked
            ? "5 incorrect passwords entered. Account login locked for 10 minutes."
            : `Invalid email or password. (${guard.attemptsLeft} attempts left)`,
        },
        { status: guard.locked ? 429 : 401 }
      );
    }

    await clearLoginAttempts(email, ip);

    // 3. Strictly fetch real role & is_admin from PostgreSQL (never trust client metadata)
    const db = getAdminSupabase() || supabase;
    const { data: prof, error: profError } = await db
      .from("profiles")
      .select("role, is_admin")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profError || !prof) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Account profile not found. Please contact support." },
        { status: 403 }
      );
    }

    // 4. Admin check: valid credentials + is_admin = true logs straight into /admin from EITHER tab
    if (prof.is_admin === true) {
      return NextResponse.json({
        ok: true,
        role: "admin",
        isAdmin: true,
        destination: "/admin",
      });
    }

    // 5. Strict Seeker <-> Recruiter check (every single login attempt)
    const actualRole = prof.role;
    if (actualRole !== "seeker" && actualRole !== "recruiter") {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Invalid account role. Please contact support." },
        { status: 403 }
      );
    }

    if (actualRole !== selectedRole) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            selectedRole === "recruiter"
              ? "Not registered as a Recruiter. This email is registered as a Job Seeker — please select Job Seeker to log in."
              : "Not registered as a Job Seeker. This email is registered as a Recruiter — please select Recruiter to log in.",
        },
        { status: 403 }
      );
    }

    // Safe relative redirect check (seeker only)
    const safeRedirect =
      actualRole === "seeker" &&
      redirectPath.startsWith("/") &&
      !redirectPath.startsWith("//")
        ? redirectPath
        : null;

    return NextResponse.json({
      ok: true,
      role: actualRole,
      isAdmin: false,
      destination:
        safeRedirect ||
        (actualRole === "recruiter" ? "/recruiter/dashboard" : "/"),
    });
  } catch (err) {
    console.error("/api/auth/login error:", err);
    return NextResponse.json(
      { error: "Authentication failed. Please try again." },
      { status: 500 }
    );
  }
}
