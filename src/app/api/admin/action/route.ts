import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/admin-supabase";
import { isSupabaseConfigured } from "@/lib/config";
import { verifySameOrigin } from "@/lib/security";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Unavailable right now." }, { status: 503 });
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
    return NextResponse.json(
      { error: "Admin service is not configured." },
      { status: 500 }
    );
  }

  const { data: me } = await admin
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!me?.is_admin) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await request.json();
  const action = String(body?.action || "");
  const targetId = String(body?.id || "");
  const value = Boolean(body?.value);

  if (!targetId) {
    return NextResponse.json({ error: "Target ID required." }, { status: 400 });
  }

  if (action === "toggle_verified") {
    const { error } = await admin
      .from("profiles")
      .update({ is_verified_recruiter: value })
      .eq("id", targetId)
      .eq("role", "recruiter");
    if (error) {
      return NextResponse.json({ error: "Failed to update recruiter." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "toggle_featured") {
    const { error } = await admin
      .from("jobs")
      .update({ is_featured: value })
      .eq("id", targetId);
    if (error) {
      return NextResponse.json({ error: "Failed to update job." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "delete_job") {
    const { error } = await admin.from("jobs").delete().eq("id", targetId);
    if (error) {
      return NextResponse.json({ error: "Failed to delete job." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
