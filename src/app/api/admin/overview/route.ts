import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/admin-supabase";
import { isSupabaseConfigured } from "@/lib/config";

export async function GET() {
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

  const [profilesRes, jobsRes, appsRes, msgsRes, feedbacksRes] = await Promise.all([
    admin
      .from("profiles")
      .select(
        "id, role, full_name, email, company_name, company_website, company_industry, location, is_verified_recruiter, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(200),
    admin
      .from("jobs")
      .select("id, job_code, title, company_name, state, location, job_type, status, is_featured, created_at, recruiter_id")
      .order("created_at", { ascending: false })
      .limit(200),
    admin.from("applications").select("status"),
    admin
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("feedbacks")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const profiles = profilesRes.data || [];
  const jobs = jobsRes.data || [];
  const apps = appsRes.data || [];
  const messages = msgsRes.data || [];
  const feedbacks = feedbacksRes.data || [];

  const recruiters = profiles.filter((p) => p.role === "recruiter");
  const seekersCount = profiles.filter((p) => p.role === "seeker").length;

  const jobsByState: Record<string, number> = {};
  for (const j of jobs) {
    const key = j.state || "unspecified";
    jobsByState[key] = (jobsByState[key] || 0) + 1;
  }

  const appFunnel: Record<string, number> = {
    applied: 0,
    shortlisted: 0,
    interview: 0,
    hired: 0,
    rejected: 0,
  };
  for (const a of apps) {
    if (a.status in appFunnel) appFunnel[a.status] += 1;
  }

  return NextResponse.json({
    analytics: {
      totalSeekers: seekersCount,
      totalRecruiters: recruiters.length,
      totalJobs: jobs.length,
      openJobs: jobs.filter((j) => j.status === "open").length,
      totalApplications: apps.length,
      jobsByState,
      appFunnel,
    },
    recruiters,
    jobs,
    messages,
    feedbacks,
  });
}
