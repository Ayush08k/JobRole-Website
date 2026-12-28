import { NextResponse, type NextRequest } from "next/server";
import { getClientIp } from "@/lib/admin-supabase";
import {
  checkLoginLockout,
  clearLoginAttempts,
  recordFailedLoginAttempt,
} from "@/lib/login-guard";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = String(body?.action || "check");
    const email = String(body?.email || "").trim().toLowerCase();
    const ip = getClientIp(request);

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Valid email is required." },
        { status: 400 }
      );
    }

    if (action === "fail") {
      const result = await recordFailedLoginAttempt(email, ip);
      return NextResponse.json(result, {
        status: result.locked ? 429 : 200,
      });
    }

    if (action === "reset") {
      await clearLoginAttempts(email, ip);
      return NextResponse.json({
        locked: false,
        remainingSeconds: 0,
        attemptsLeft: 5,
      });
    }

    const result = await checkLoginLockout(email, ip);
    return NextResponse.json(result, {
      status: result.locked ? 429 : 200,
    });
  } catch (err) {
    console.error("/api/auth/login-guard error:", err);
    return NextResponse.json(
      { error: "Unable to verify login status right now." },
      { status: 500 }
    );
  }
}
