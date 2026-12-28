import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminSupabase, getClientIp } from "@/lib/admin-supabase";
import { isSupabaseConfigured, SITE_NAME } from "@/lib/config";
import { sendTransactionalEmail } from "@/lib/mailer";
import {
  checkRateLimit,
  isValidImageMagicBytes,
  verifySameOrigin,
} from "@/lib/security";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`feedback:${ip}`, 5, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many feedback submissions. Please wait ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const problem = String(body?.problem || "").trim();
    const pageUrl = String(body?.pageUrl || "").trim().slice(0, 300);
    let userName = String(body?.userName || "").trim().slice(0, 120);
    let userEmail = String(body?.userEmail || "").trim().slice(0, 160);
    let userRole = String(body?.userRole || "Guest").trim().slice(0, 40);

    if (problem.length < 5) {
      return NextResponse.json(
        { error: "Please describe the problem (at least 5 characters)." },
        { status: 400 }
      );
    }

    if (problem.length > 3000) {
      return NextResponse.json(
        { error: "Feedback message is too long (maximum 3,000 characters)." },
        { status: 400 }
      );
    }

    let userId: string | null = null;
    let isVerifiedUser = false;
    // Prefer authenticated user details when available
    if (isSupabaseConfigured()) {
      try {
        const supabase = await createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          userId = user.id;
          isVerifiedUser = true;
          userEmail = user.email || userEmail;
          const { data: prof } = await supabase
            .from("profiles")
            .select("full_name, role")
            .eq("id", user.id)
            .maybeSingle();
          if (prof?.full_name) userName = prof.full_name;
          if (prof?.role) userRole = prof.role;
        }
      } catch {
        // Fallback to submitted metadata
      }
    }

    // Validate optional image attachment
    const attachments: { name: string; content: string }[] = [];
    let attachedFilename = "";
    if (body?.image && typeof body.image === "object") {
      const rawName = String(body.image.name || "feedback-image.png");
      const rawType = String(body.image.type || "");
      const rawData = String(body.image.base64 || "");

      if (!ALLOWED_TYPES.has(rawType)) {
        return NextResponse.json(
          { error: "Only PNG, JPG, WEBP, or GIF images are allowed." },
          { status: 400 }
        );
      }

      const cleanedBase64 = rawData.includes(",")
        ? rawData.split(",")[1]
        : rawData;

      const approxBytes = Math.ceil((cleanedBase64.length * 3) / 4);
      if (approxBytes > MAX_IMAGE_BYTES) {
        return NextResponse.json(
          { error: "Image is too large. Maximum allowed size is 2 MB." },
          { status: 400 }
        );
      }

      if (cleanedBase64) {
        const decodedBuf = Buffer.from(cleanedBase64, "base64");
        if (decodedBuf.length > MAX_IMAGE_BYTES) {
          return NextResponse.json(
            { error: "Image is too large. Maximum allowed size is 2 MB." },
            { status: 400 }
          );
        }
        if (!isValidImageMagicBytes(decodedBuf, rawType)) {
          return NextResponse.json(
            { error: "Invalid or corrupted image file. Please upload a real PNG, JPG, WEBP, or GIF." },
            { status: 400 }
          );
        }
        const safeName = rawName
          .replace(/[^a-zA-Z0-9._-]+/g, "_")
          .slice(0, 60) || "screenshot.png";
        attachedFilename = safeName;
        attachments.push({ name: safeName, content: cleanedBase64 });
      }
    }

    const toEmail =
      process.env.FEEDBACK_TO_EMAIL || process.env.BREVO_SENDER_EMAIL;

    const roleLabel =
      userRole === "recruiter"
        ? "Recruiter"
        : userRole === "seeker"
        ? "Job Seeker"
        : userRole || "Guest";

    const htmlContent = `
      <div style="font-family:Arial,sans-serif;max-width:580px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;">
        <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#2557a7;">${escapeHtml(SITE_NAME)}</p>
        <h2 style="margin:0 0 16px;font-size:20px;color:#0f172a;">Feedback</h2>
        <div style="padding:14px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;margin-bottom:16px;font-size:13px;color:#334155;line-height:1.6;">
          <p style="margin:0;"><strong>From:</strong> ${escapeHtml(userName || "Anonymous")}${isVerifiedUser ? "" : " (unverified sender)"}</p>
          <p style="margin:0;"><strong>Email:</strong> ${escapeHtml(userEmail || "Not provided")}</p>
          <p style="margin:0;"><strong>Role:</strong> ${escapeHtml(roleLabel)}</p>
          ${pageUrl ? `<p style="margin:0;"><strong>Page:</strong> ${escapeHtml(pageUrl)}</p>` : ""}
          <p style="margin:0;"><strong>Image Attached:</strong> ${attachedFilename ? escapeHtml(attachedFilename) : "None"}</p>
        </div>
        <div style="padding:16px;border-radius:12px;background:#ffffff;border:1px solid #cbd5e1;">
          <p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;color:#64748b;">Problem / Feedback</p>
          <p style="margin:0;font-size:14px;color:#0f172a;white-space:pre-wrap;line-height:1.6;">${escapeHtml(problem)}</p>
        </div>
      </div>
    `;

    // 1. Send email with exact subject "Feedback" (plus optional screenshot attachment)
    let emailed = false;
    if (toEmail) {
      const mailRes = await sendTransactionalEmail({
        toEmail,
        toName: SITE_NAME,
        subject: "Feedback",
        htmlContent,
        replyToEmail: userEmail || undefined,
        attachments: attachments.length > 0 ? attachments : undefined,
      });
      emailed = mailRes.ok;
    }

    // 2. Persist feedback record in public.feedbacks (non-blocking if DB hasn't been updated yet)
    let saved = false;
    if (isSupabaseConfigured()) {
      try {
        const db = getAdminSupabase() || (await createClient());
        const { error: dbErr } = await db.from("feedbacks").insert({
          user_id: userId,
          user_name: userName,
          user_email: userEmail,
          user_role: roleLabel,
          page_url: pageUrl,
          problem,
          image_filename: attachedFilename,
          emailed,
        });
        if (!dbErr) saved = true;
      } catch {
        // Non-blocking fallback
      }
    }

    if (!emailed && !saved) {
      return NextResponse.json(
        { error: "Unable to send feedback right now. Please try again later." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      emailed,
      saved,
      message: "Thank you! Your feedback has been sent successfully.",
    });
  } catch (err) {
    console.error("/api/feedback error:", err);
    return NextResponse.json(
      { error: "Unable to send feedback right now. Please try again later." },
      { status: 500 }
    );
  }
}
