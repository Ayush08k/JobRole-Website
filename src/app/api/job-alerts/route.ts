import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/config";
import { verifySameOrigin } from "@/lib/security";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ alerts: [] });
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("job_alerts")
    .select("*")
    .eq("seeker_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Unable to load job alerts." },
      { status: 500 }
    );
  }
  return NextResponse.json({ alerts: data || [] });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Job alerts are unavailable right now." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = await request.json();
  const field = String(body?.field || "").trim();
  const state = String(body?.state || "all-openings").trim();

  if (!field) {
    return NextResponse.json(
      { error: "Please select a job field." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("job_alerts")
    .upsert(
      {
        seeker_id: user.id,
        email: user.email.toLowerCase(),
        field,
        state: state || "all-openings",
        active: true,
      },
      { onConflict: "email,field,state" }
    )
    .select("*")
    .single();

  if (error) {
    console.error("/api/job-alerts POST error:", error.message);
    return NextResponse.json(
      { error: "Unable to save job alert right now." },
      { status: 500 }
    );
  }

  return NextResponse.json({ alert: data });
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "Alert ID required." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { error } = await supabase
    .from("job_alerts")
    .delete()
    .eq("id", id)
    .eq("seeker_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Unable to delete job alert." },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true });
}
