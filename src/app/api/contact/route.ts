import { NextResponse, type NextRequest } from "next/server";
import { parseContact } from "@/lib/contact";
import { rateLimit } from "@/lib/rate-limit";

/**
 * POST /api/contact
 * Body (JSON): { name, email, company?, service, budget?, message, consent, locale? }
 *
 * Valid requests are forwarded to CONTACT_WEBHOOK_URL (Slack, Zapier, Make, your CRM...)
 * when it is set; otherwise they are logged on the server.
 */
export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const limit = rateLimit(`contact:${ip}`);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const { data, errors } = parseContact(body);

  // Honeypot filled in: pretend success so bots learn nothing.
  if (data.website) return NextResponse.json({ ok: true }, { status: 201 });

  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { ok: false, error: "validation_failed", fields: Object.keys(errors) },
      { status: 422 },
    );
  }

  const lead = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    name: data.name,
    email: data.email,
    company: data.company,
    service: data.service,
    budget: data.budget,
    message: data.message,
    locale: data.locale,
  };

  const webhook = process.env.CONTACT_WEBHOOK_URL;
  if (webhook) {
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lead),
      });
      if (!res.ok) throw new Error(`Webhook responded ${res.status}`);
    } catch (err) {
      console.error("[contact] webhook delivery failed", err);
      return NextResponse.json({ ok: false, error: "delivery_failed" }, { status: 502 });
    }
  } else {
    console.info("[contact] new lead", lead);
  }

  return NextResponse.json({ ok: true, id: lead.id }, { status: 201 });
}
