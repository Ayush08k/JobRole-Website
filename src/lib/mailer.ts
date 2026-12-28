import { SITE_NAME, SITE_URL } from "@/lib/config";
import type { ApplicationStatus, Job } from "@/lib/types";

interface SendEmailParams {
  toEmail: string;
  toName?: string;
  subject: string;
  htmlContent: string;
  replyToEmail?: string;
  attachments?: { name: string; content: string }[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendTransactionalEmail({
  toEmail,
  toName,
  subject,
  htmlContent,
  replyToEmail,
  attachments,
}: SendEmailParams): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || SITE_NAME;

  if (!apiKey || !senderEmail) {
    return { ok: false, skipped: true, error: "Email service not configured." };
  }

  try {
    const payload: Record<string, unknown> = {
      sender: { name: senderName, email: senderEmail },
      to: [{ email: toEmail, name: toName || toEmail }],
      subject,
      htmlContent,
    };
    if (replyToEmail && replyToEmail.includes("@")) {
      payload.replyTo = { email: replyToEmail };
    }
    if (attachments && attachments.length > 0) {
      payload.attachment = attachments.map((a) => ({
        name: a.name,
        content: a.content,
      }));
    }

    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("Mailer error:", res.status, errText);
      return { ok: false, error: "Unable to send email." };
    }
    return { ok: true };
  } catch (err) {
    console.error("Mailer network error:", err);
    return { ok: false, error: "Unable to send email." };
  }
}

const STATUS_EMAIL_COPY: Record<
  Exclude<ApplicationStatus, "applied">,
  { label: string; headline: string; accent: string; body: string }
> = {
  shortlisted: {
    label: "Shortlisted",
    headline: "Great news — you've been shortlisted!",
    accent: "#059669",
    body: "The hiring team reviewed your profile and shortlisted your application for the next step.",
  },
  interview: {
    label: "Interview Scheduled",
    headline: "Your interview is scheduled",
    accent: "#7c3aed",
    body: "Congratulations! The recruiter would like to speak with you for an interview.",
  },
  hired: {
    label: "Hired",
    headline: "Congratulations — you're hired!",
    accent: "#d97706",
    body: "The hiring team has updated your application status to Hired.",
  },
  rejected: {
    label: "Not Selected",
    headline: "Application status update",
    accent: "#64748b",
    body: "Thank you for applying. The recruiter has decided not to move forward with your application for this role.",
  },
};

export async function sendApplicationStatusEmail(params: {
  toEmail: string;
  toName: string;
  jobTitle: string;
  companyName: string;
  status: ApplicationStatus;
  interviewAt?: string | null;
  interviewMode?: string | null;
  interviewLink?: string | null;
}): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  if (params.status === "applied") {
    return { ok: true, skipped: true };
  }

  const copy = STATUS_EMAIL_COPY[params.status];
  if (!copy) return { ok: true, skipped: true };

  const safeName = escapeHtml(params.toName || "Candidate");
  const safeTitle = escapeHtml(params.jobTitle);
  const safeCompany = escapeHtml(params.companyName);

  let interviewBlock = "";
  if (params.status === "interview" && (params.interviewAt || params.interviewMode || params.interviewLink)) {
    const formattedDate = params.interviewAt
      ? new Date(params.interviewAt).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Kolkata",
        }) + " IST"
      : "";
    interviewBlock = `
      <div style="margin:20px 0;padding:16px;border-radius:12px;background:#f5f3ff;border:1px solid #ddd6fe;">
        <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#5b21b6;">Interview Details</p>
        ${formattedDate ? `<p style="margin:4px 0;font-size:14px;color:#1e293b;"><strong>Date &amp; Time:</strong> ${escapeHtml(formattedDate)}</p>` : ""}
        ${params.interviewMode ? `<p style="margin:4px 0;font-size:14px;color:#1e293b;"><strong>Mode:</strong> ${escapeHtml(params.interviewMode)}</p>` : ""}
        ${params.interviewLink ? `<p style="margin:4px 0;font-size:14px;color:#1e293b;"><strong>Link / Venue:</strong> ${escapeHtml(params.interviewLink)}</p>` : ""}
      </div>
    `;
  }

  const htmlContent = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;">
      <p style="margin:0 0 12px;font-size:13px;font-weight:700;color:#2557a7;">${escapeHtml(SITE_NAME)}</p>
      <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:${copy.accent}1a;color:${copy.accent};font-size:12px;font-weight:700;">
        ${escapeHtml(copy.label)}
      </span>
      <h2 style="margin:14px 0 8px;font-size:20px;color:#0f172a;">${escapeHtml(copy.headline)}</h2>
      <p style="margin:0 0 14px;font-size:14px;color:#334155;line-height:1.5;">
        Hi ${safeName},<br/><br/>
        ${escapeHtml(copy.body)}
      </p>
      <div style="margin:16px 0;padding:14px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;">
        <p style="margin:0;font-size:15px;font-weight:700;color:#0f172a;">${safeTitle}</p>
        <p style="margin:4px 0 0;font-size:13px;color:#475569;">${safeCompany}</p>
      </div>
      ${interviewBlock}
      <a href="${SITE_URL}/seeker/dashboard" style="display:inline-block;margin-top:8px;padding:12px 20px;border-radius:10px;background:#2557a7;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">
        View My Applications
      </a>
      <p style="margin:24px 0 0;font-size:12px;color:#94a3b8;">
        This update was sent by ${escapeHtml(SITE_NAME)}.
      </p>
    </div>
  `;

  return sendTransactionalEmail({
    toEmail: params.toEmail,
    toName: params.toName,
    subject: `${copy.label}: ${params.jobTitle} at ${params.companyName}`,
    htmlContent,
  });
}

export async function sendJobAlertEmail(params: {
  toEmail: string;
  field: string;
  stateLabel: string;
  jobs: Pick<Job, "id" | "title" | "company_name" | "location" | "job_type">[];
}): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const rows = params.jobs
    .slice(0, 10)
    .map(
      (j) => `
      <div style="padding:12px 0;border-bottom:1px solid #e2e8f0;">
        <a href="${SITE_URL}/jobs/${encodeURIComponent(j.id)}" style="font-size:15px;font-weight:700;color:#2557a7;text-decoration:none;">
          ${escapeHtml(j.title)}
        </a>
        <p style="margin:3px 0 0;font-size:13px;color:#475569;">
          ${escapeHtml(j.company_name)} · ${escapeHtml(j.location)} · ${escapeHtml(j.job_type)}
        </p>
      </div>`
    )
    .join("");

  const htmlContent = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;">
      <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#2557a7;">${escapeHtml(SITE_NAME)} Job Alert</p>
      <h2 style="margin:0 0 6px;font-size:20px;color:#0f172a;">New ${escapeHtml(params.field)} openings</h2>
      <p style="margin:0 0 16px;font-size:13px;color:#64748b;">Location filter: ${escapeHtml(params.stateLabel)}</p>
      ${rows}
      <a href="${SITE_URL}/jobs" style="display:inline-block;margin-top:20px;padding:12px 20px;border-radius:10px;background:#2557a7;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">
        Explore All Openings
      </a>
      <p style="margin:20px 0 0;font-size:12px;color:#94a3b8;">
        Manage your job alerts anytime from your dashboard.
      </p>
    </div>
  `;

  return sendTransactionalEmail({
    toEmail: params.toEmail,
    subject: `${params.jobs.length} new ${params.field} job${params.jobs.length === 1 ? "" : "s"} on ${SITE_NAME}`,
    htmlContent,
  });
}
