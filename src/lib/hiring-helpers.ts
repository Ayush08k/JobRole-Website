import type { Application, Job, Profile } from "@/lib/types";
import { STATUS_STYLES } from "@/lib/config";

/**
 * Computes a transparent 0-100% skill/experience/field match score between
 * a candidate profile and a job posting.
 */
export function computeSkillMatch(
  job?: Partial<Job> | null,
  seeker?: Partial<Profile> | null
): number {
  if (!job || !seeker) return 0;

  let earned = 0;
  let total = 0;

  // 1. Skills overlap (weight: 60)
  const jobSkills = (job.skills || []).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const seekerSkills = (seeker.skills || []).map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (jobSkills.length > 0) {
    total += 60;
    const matched = jobSkills.filter((js) =>
      seekerSkills.some((ss) => ss === js || ss.includes(js) || js.includes(ss))
    ).length;
    earned += Math.round((matched / jobSkills.length) * 60);
  }

  // 2. Experience fit (weight: 25)
  const expMin = Number(job.experience_min ?? 0);
  const expMax = Number(job.experience_max ?? 20);
  const seekerExp = Number(seeker.experience_years ?? 0);
  total += 25;
  if (seekerExp >= expMin && seekerExp <= expMax) {
    earned += 25;
  } else if (seekerExp >= Math.max(0, expMin - 1) && seekerExp <= expMax + 2) {
    earned += 14;
  } else if (seekerExp > expMax) {
    earned += 18;
  }

  // 3. Interested field / target role alignment (weight: 15)
  const jobField = (job.field || "").trim().toLowerCase();
  const jobTitle = (job.title || "").trim().toLowerCase();
  const fields = (seeker.interested_fields || []).map((f) => f.trim().toLowerCase()).filter(Boolean);
  const targetRole = (seeker.target_role || "").trim().toLowerCase();
  if (jobField || jobTitle) {
    total += 15;
    const fieldHit =
      (jobField && fields.some((f) => f === jobField || f.includes(jobField) || jobField.includes(f))) ||
      (targetRole && jobTitle.includes(targetRole.split(" ")[0]));
    if (fieldHit) earned += 15;
  }

  if (total === 0) return 0;
  return Math.max(0, Math.min(100, Math.round((earned / total) * 100)));
}

/**
 * Neutralizes CSV formula injection (Excel / Google Sheets) and applies RFC 4180 quoting.
 */
function safeCsvCell(raw: unknown): string {
  let str = raw === null || raw === undefined ? "" : String(raw);
  // Collapse CRLF/CR inside cells cleanly while keeping readable spacing
  str = str.replace(/\r\n/g, " ").replace(/[\r\n]/g, " ").trim();
  // Neutralize formula prefixes (=, +, -, @, tab)
  if (/^[=+\-@\t]/.test(str)) {
    str = `'${str}`;
  }
  // Escape double quotes and wrap in quotes per RFC 4180
  return `"${str.replace(/"/g, '""')}"`;
}

function formatCsvDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

/**
 * Exports ONLY clean, necessary candidate details — zero internal IDs,
 * raw JSON, tokens, or unrelated system fields.
 */
export function downloadApplicantsCsv(
  applications: Application[],
  job: Pick<Job, "job_code" | "title" | "skills" | "experience_min" | "experience_max" | "field">
): void {
  const headers = [
    "Candidate Name",
    "Email",
    "Phone",
    "Location",
    "Status",
    "Match %",
    "Experience (Years)",
    "Education",
    "Current / Target Role",
    "Key Skills",
    "Notice Period",
    "Expected Salary (INR)",
    "Applied Date",
    "Interview Date",
    "Interview Mode",
    "Interview Link / Venue",
  ];

  const rows = applications.map((app) => {
    const s = app.seeker;
    const statusLabel = STATUS_STYLES[app.status]?.label || app.status;
    const matchPct = computeSkillMatch(job, s);
    return [
      s?.full_name || "",
      s?.email || "",
      s?.phone || "",
      s?.location || "",
      statusLabel,
      `${matchPct}%`,
      s?.experience_years ?? "",
      s?.highest_education || "",
      s?.target_role || s?.headline || "",
      (s?.skills || []).join(", "),
      app.notice_period || "",
      app.expected_salary ?? "",
      formatCsvDate(app.created_at),
      formatCsvDate(app.interview_at),
      app.interview_mode || "",
      app.interview_link || "",
    ].map(safeCsvCell).join(",");
  });

  // Prefix UTF-8 BOM so Microsoft Excel opens Indian characters & ₹ cleanly
  const csvContent = "\uFEFF" + [headers.map(safeCsvCell).join(","), ...rows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const safeSlug = (job.job_code || job.title || "applicants")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 50);

  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeSlug || "job"}_applicants.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Formats an application deadline cleanly and reports whether it is expired.
 */
export function getDeadlineInfo(expiresAt?: string | null): {
  expired: boolean;
  label: string | null;
} {
  if (!expiresAt) return { expired: false, label: null };
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return { expired: false, label: null };
  const expired = date.getTime() < Date.now();
  const label = date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return { expired, label };
}

/**
 * Safely validates external URLs (http/https only) to block javascript: links.
 */
export function isSafeHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Routes private resume references through the authorized short-lived signed URL endpoint.
 * Leaves non-storage demo/local URLs untouched only if they are safe http/https URLs.
 */
export function resumeViewerUrl(
  raw?: string | null,
  mode: "view" | "download" = "view"
): string {
  const val = (raw || "").trim();
  if (!val) return "";
  const isStoragePath =
    !val.includes("://") ||
    val.includes("/storage/v1/object/public/resumes/") ||
    val.includes("/storage/v1/object/sign/resumes/") ||
    val.includes("/storage/v1/object/authenticated/resumes/");
  if (isStoragePath) {
    return `/api/resumes/signed-url?ref=${encodeURIComponent(val)}&mode=${mode}`;
  }
  return isSafeHttpUrl(val) ? val : "";
}
