import { NextResponse, type NextRequest } from "next/server";
import { getAdminSupabase, getClientIp } from "@/lib/admin-supabase";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/config";
import { checkRateLimit, verifySameOrigin } from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`contact:${ip}`, 5, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many messages sent. Please wait ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const subject = String(body?.subject || "").trim();
    const message = String(body?.message || "").trim();

    if (name.length < 2 || !email.includes("@") || message.length < 10) {
      return NextResponse.json(
        {
          error:
            "Please provide your name, a valid email address, and a message of at least 10 characters.",
        },
        { status: 400 }
      );
    }

    if (name.length > 120 || subject.length > 160 || message.length > 3000) {
      return NextResponse.json(
        { error: "Message exceeds maximum allowed length." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        message: "Thank you for reaching out! We have received your message.",
      });
    }

    const db = getAdminSupabase() || (await createClient());
    const { error } = await db.from("contact_messages").insert({
      name,
      email,
      subject,
      message,
    });

    if (error) {
      console.error("/api/contact error:", error.message);
      return NextResponse.json(
        { error: "Unable to send your message right now. Please try again later." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Thank you for reaching out! Our team will respond shortly.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process your request right now." },
      { status: 500 }
    );
  }
}
