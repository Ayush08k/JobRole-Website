import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/admin-supabase";
import { isSupabaseConfigured } from "@/lib/config";
import { verifySameOrigin } from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Account deletion is not available right now." },
        { status: 503 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const admin = getAdminSupabase();
    if (!admin) {
      console.error("/api/auth/delete-account: service role key missing.");
      return NextResponse.json(
        { error: "Account deletion is temporarily unavailable." },
        { status: 500 }
      );
    }

    const { error: deleteErr } = await admin.auth.admin.deleteUser(user.id);
    if (deleteErr) {
      console.error("Delete account error:", deleteErr.message);
      return NextResponse.json(
        { error: "Unable to delete your account right now." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Your account has been permanently deleted.",
    });
  } catch (err) {
    console.error("/api/auth/delete-account error:", err);
    return NextResponse.json(
      { error: "Unable to delete your account right now." },
      { status: 500 }
    );
  }
}
