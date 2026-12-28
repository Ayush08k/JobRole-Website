import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/admin-supabase";
import { extractResumeStoragePath } from "@/lib/security";
import { isSupabaseConfigured } from "@/lib/config";

export async function GET(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Unavailable." }, { status: 503 });
    }

    const { searchParams } = new URL(request.url);
    const ref = searchParams.get("ref") || "";
    const mode = searchParams.get("mode") === "download" ? "download" : "view";
    const path = extractResumeStoragePath(ref);

    if (!path) {
      return NextResponse.json(
        { error: "Invalid resume reference." },
        { status: 400 }
      );
    }

    const ownerId = path.split("/")[0] || "";
    if (!/^[0-9a-f-]{36}$/i.test(ownerId)) {
      return NextResponse.json(
        { error: "Invalid resume path." },
        { status: 400 }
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
      return NextResponse.json(
        { error: "Resume service temporarily unavailable." },
        { status: 500 }
      );
    }

    // Strict authorization check: owner OR admin OR recruiter of a job this seeker applied to
    let authorized = user.id === ownerId;

    if (!authorized) {
      const { data: me } = await admin
        .from("profiles")
        .select("role, is_admin")
        .eq("id", user.id)
        .maybeSingle();

      if (me?.is_admin === true) {
        authorized = true;
      } else if (me?.role === "recruiter") {
        const { data: matchedApp } = await admin
          .from("applications")
          .select("id, job:jobs!inner(recruiter_id)")
          .eq("seeker_id", ownerId)
          .eq("job.recruiter_id", user.id)
          .limit(1)
          .maybeSingle();
        if (matchedApp) authorized = true;
      }
    }

    if (!authorized) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const { data: signed, error: signErr } = await admin.storage
      .from("resumes")
      .createSignedUrl(path, 300, { download: mode === "download" });

    if (signErr || !signed?.signedUrl) {
      return NextResponse.json(
        { error: "Resume file not found." },
        { status: 404 }
      );
    }

    return NextResponse.redirect(signed.signedUrl, 302);
  } catch (err) {
    console.error("/api/resumes/signed-url error:", err);
    return NextResponse.json(
      { error: "Unable to open resume." },
      { status: 500 }
    );
  }
}
