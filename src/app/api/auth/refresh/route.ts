import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/config";

/**
 * Backend JWT refresh endpoint.
 * Uses SSR cookies to silently refresh the user's session token without forcing re-login.
 */
export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ refreshed: false });
  }

  try {
    const supabase = await createClient();
    const {
      data: { session },
      error,
    } = await supabase.auth.refreshSession();

    if (error || !session) {
      return NextResponse.json(
        { refreshed: false, error: "No active session." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      refreshed: true,
      expiresAt: session.expires_at,
    });
  } catch {
    return NextResponse.json(
      { refreshed: false, error: "Could not refresh session." },
      { status: 500 }
    );
  }
}
