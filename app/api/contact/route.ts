import { NextResponse } from "next/server";

/**
 * Contact-form endpoint. Replaces Webflow's built-in form handling.
 *
 * Delivery, in order:
 *  1. Resend (email), when RESEND_API_KEY is set. Optional CONTACT_TO / CONTACT_FROM.
 *  2. Otherwise the form inbox of the former Webflow site, where enquiries were kept until now.
 * If neither accepts the message the visitor gets an error with our email address,
 * so an enquiry is never lost behind a success message.
 */
export const runtime = "nodejs";

const TO = process.env.CONTACT_TO || "info@thespark.ai";
const FROM = process.env.CONTACT_FROM || "SPARK Website <onboarding@resend.dev>";

const WEBFLOW_SITE_ID = "643bfb5eaa88cb841d411dab";
const WEBFLOW_FORM_ELEMENT = "5932c7c3-5fbc-a574-6eab-e18d4f4a9d64";
const WEBFLOW_FORMS: Record<string, { name: string; pageId: string; path: string }> = {
  contact: { name: "Contact Us Form", pageId: "647df7f6dd424ca4138d51f0", path: "/contact" },
  "lp-contact": { name: "Landing page (March 24) Form", pageId: "65db3b900a532e0e8d107ee8", path: "/lp/contact" },
};
/** our field name -> Webflow field name */
const WEBFLOW_FIELDS: Record<string, string> = {
  "Searching-for": "Searching for",
  "Full-Name": "Full Name",
  Company: "Company",
  email: "Email",
  Phone: "Phone",
  "hear-you-from": "hear you from",
  Message: "Message",
};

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

async function sendToWebflow(body: Record<string, string>, source: string) {
  const form = WEBFLOW_FORMS[source] ?? WEBFLOW_FORMS.contact;
  const params = new URLSearchParams({
    name: form.name,
    pageId: form.pageId,
    elementId: WEBFLOW_FORM_ELEMENT,
    domain: "www.thespark.ai",
    source: `https://www.thespark.ai${form.path}`,
    test: "false",
    dolphin: "false",
  });
  for (const [key, label] of Object.entries(WEBFLOW_FIELDS)) {
    if (key in body) params.append(`fields[${label}]`, String(body[key]).trim());
  }
  const res = await fetch(`https://webflow.com/api/v1/form/${WEBFLOW_SITE_ID}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", Accept: "application/json" },
    body: params,
  });
  if (!res.ok) console.error("[contact] webflow error", res.status, (await res.text()).slice(0, 300));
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
    if (await sendToWebflow(body, source)) {
      return NextResponse.json({ ok: true, via: "inbox" });
    }
  } catch (err) {
    console.error("[contact] delivery failed", err);
  }
  return NextResponse.json({ error: "We could not send your message" }, { status: 502 });
}
