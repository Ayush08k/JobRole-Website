import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/config";

/**
 * Backend JWT refresh endpoint.
 * Uses Supabase SSR cookies to silently issue a fresh JWT token
 * without forcing the Job Seeker or Recruiter to log in again.
 */
export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      refreshed: false,
      reason: "Supabase not configured (local demo mode).",
    });
  }

  try {
    const supabase = await createClient();
    const {
      data: { session },
      error,
    } = await supabase.auth.refreshSession();

    if (error || !session) {
      return NextResponse.json(
        { refreshed: false, error: error?.message || "No active session" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      refreshed: true,
      expiresAt: session.expires_at,
      userId: session.user.id,
    });
  } catch {
    return NextResponse.json(
      { refreshed: false, error: "Could not refresh JWT session" },
      { status: 500 }
    );
  }
}
