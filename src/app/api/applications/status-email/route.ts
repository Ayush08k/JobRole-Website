import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/admin-supabase";
import { isSupabaseConfigured } from "@/lib/config";
import { sendApplicationStatusEmail } from "@/lib/mailer";
import type { ApplicationStatus } from "@/lib/types";

const ALLOWED_STATUSES: ApplicationStatus[] = [
  "shortlisted",
  "interview",
  "rejected",
  "hired",
];

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const body = await request.json();
    const applicationId = String(body?.applicationId || "").trim();
    const status = String(body?.status || "").trim() as ApplicationStatus;

    if (!applicationId || !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Valid application ID and status are required." },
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

    const db = getAdminSupabase() || supabase;
    const { data: app, error } = await db
      .from("applications")
      .select(
        "id, job_id, seeker_id, interview_at, interview_mode, interview_link, job:jobs(title, company_name, recruiter_id), seeker:profiles(full_name, email)"
      )
      .eq("id", applicationId)
      .maybeSingle();

    if (error || !app) {
      return NextResponse.json(
        { error: "Application not found." },
        { status: 404 }
      );
    }

    const jobRow = Array.isArray(app.job) ? app.job[0] : app.job;
    const seekerRow = Array.isArray(app.seeker) ? app.seeker[0] : app.seeker;

    if (!jobRow || jobRow.recruiter_id !== user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    if (!seekerRow?.email) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const result = await sendApplicationStatusEmail({
      toEmail: seekerRow.email,
      toName: seekerRow.full_name || "Candidate",
      jobTitle: jobRow.title || "Role",
      companyName: jobRow.company_name || "Company",
      status,
      interviewAt: body?.interviewAt || app.interview_at || null,
      interviewMode: body?.interviewMode || app.interview_mode || null,
      interviewLink: body?.interviewLink || app.interview_link || null,
    });

    return NextResponse.json({ ok: result.ok, skipped: result.skipped ?? false });
  } catch (err) {
    console.error("/api/applications/status-email error:", err);
    return NextResponse.json(
      { error: "Unable to send status update email." },
      { status: 500 }
    );
  }
}
