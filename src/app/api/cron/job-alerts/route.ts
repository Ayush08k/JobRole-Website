import { NextResponse, type NextRequest } from "next/server";
import { getAdminSupabase } from "@/lib/admin-supabase";
import { getStateLabel, isSupabaseConfigured } from "@/lib/config";
import { sendJobAlertEmail } from "@/lib/mailer";
import { safeEqual } from "@/lib/security";
import type { Job } from "@/lib/types";

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization") || "";

  if (!cronSecret || !safeEqual(authHeader, `Bearer ${cronSecret}`)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, sent: 0, skipped: true });
  }

  const admin = getAdminSupabase();
  if (!admin) {
    return NextResponse.json(
      { error: "Admin client unavailable." },
      { status: 500 }
    );
  }

  const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const nowIso = new Date().toISOString();

  const [alertsRes, jobsRes] = await Promise.all([
    admin.from("job_alerts").select("*").eq("active", true),
    admin
      .from("jobs")
      .select("id, title, company_name, field, state, location, job_type, created_at")
      .eq("status", "open")
      .gte("created_at", sinceIso)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order("created_at", { ascending: false }),
  ]);

  const alerts = alertsRes.data || [];
  const newJobs = (jobsRes.data || []) as Pick<
    Job,
    "id" | "title" | "company_name" | "field" | "state" | "location" | "job_type" | "created_at"
  >[];

  let sent = 0;

  for (const alert of alerts) {
    const fieldToken = String(alert.field || "").toLowerCase();
    const stateSlug = String(alert.state || "all-openings");
    const matching = newJobs.filter((j) => {
      const fieldMatch =
        !fieldToken ||
        (j.field || "").toLowerCase().includes(fieldToken) ||
        j.title.toLowerCase().includes(fieldToken.split(" ")[0]);
      const stateMatch =
        stateSlug === "all-openings" || j.state === stateSlug;
      return fieldMatch && stateMatch;
    });

    if (matching.length === 0) continue;

    const mailRes = await sendJobAlertEmail({
      toEmail: alert.email,
      field: alert.field,
      stateLabel: getStateLabel(stateSlug),
      jobs: matching,
    });

    if (mailRes.ok) {
      sent += 1;
      await admin
        .from("job_alerts")
        .update({ last_sent_at: nowIso })
        .eq("id", alert.id);
    }
  }

  // Clean up expired OTPs and stale rate-limit / lockout entries during daily maintenance
  await Promise.all([
    admin.from("email_otps").delete().lt("expires_at", nowIso),
    admin.from("login_attempts").delete().lt("updated_at", sinceIso),
  ]);

  return NextResponse.json({ ok: true, alertsChecked: alerts.length, sent });
}
