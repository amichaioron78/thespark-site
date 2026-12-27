import { NextResponse } from "next/server";

/**
 * Contact-form endpoint. Replaces Webflow's built-in form handling.
 *
 * Delivery: Resend (email), when RESEND_API_KEY is set. Optional CONTACT_TO / CONTACT_FROM.
 * When the message was not delivered the endpoint answers with an error and the form offers
 * the visitor the same message as a ready email, so an enquiry is never lost behind a success message.
 */
export const runtime = "nodejs";

const TO = process.env.CONTACT_TO || "info@thespark.ai";
const FROM = process.env.CONTACT_FROM || "SPARK Website <onboarding@resend.dev>";

async function sendWithResend(key: string, email: string, name: string, source: string, text: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM,
      to: [TO],
      reply_to: email,
      subject: `New website inquiry from ${name}${source ? ` (${source})` : ""}`,
      text,
    }),
  });
  if (!res.ok) console.error("[contact] resend error", res.status, await res.text());
  return res.ok;
}

export async function POST(req: Request) {
  let body: Record<string, string>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (body.website) return NextResponse.json({ ok: true }); // honeypot

  const email = String(body.email || "").trim();
  const name = String(body["Full-Name"] || "").trim();
  const source = String(body.source || "");
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: "Please provide your name and a valid email" }, { status: 400 });
  }

  const text = Object.entries(body)
    .filter(([k]) => k !== "website")
    .map(([k, v]) => `${k.replace(/-/g, " ")}: ${String(v).trim()}`)
    .join("\n");

  const key = process.env.RESEND_API_KEY;
  try {
    if (key && (await sendWithResend(key, email, name, source, text))) {
      return NextResponse.json({ ok: true, via: "email" });
    }
    if (!key) console.error("[contact] not delivered: RESEND_API_KEY is not set");
  } catch (err) {
    console.error("[contact] delivery failed", err);
  }
  return NextResponse.json({ error: "We could not send your message", undelivered: true }, { status: 502 });
}
