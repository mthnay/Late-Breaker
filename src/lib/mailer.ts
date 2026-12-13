import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { query } from "./db";
import { getSettingsFresh } from "./settings";
import { topicLabel } from "./format";
import { site } from "./site";

/** SMTP comes from environment variables (secrets never live in the database). */
export function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
}

let transporter: Transporter | null = null;
function getTransport() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT ?? 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

/** Sends one message through the configured SMTP server (callers check smtpConfigured() first). */
export async function sendMail(opts: { to: string; subject: string; text: string; html: string; replyTo?: { name: string; address: string }; headers?: Record<string, string> }) {
  await getTransport().sendMail({ from: process.env.SMTP_FROM, ...opts });
}

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type NewRequestMail = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  service: string;
  details?: string;
  message: string;
  locale?: string;
};

/**
 * Emails the site owner about a new contact request.
 * Silently skipped when SMTP or the notification address is not configured.
 */
export async function notifyNewRequest(lead: NewRequestMail) {
  if (!smtpConfigured()) return;
  const { notify_email } = await getSettingsFresh();
  if (!notify_email) return;

  const { rows } = await query<{ title_tr: string }>("SELECT title_tr FROM services WHERE slug = $1", [lead.service]);
  const service = topicLabel(lead.service, rows[0]?.title_tr);
  const adminUrl = `${site.url.replace(/\/$/, "")}/admin/requests/${lead.id}`;

  const fields: [string, string][] = [
    ["Ad Soyad", lead.name],
    ["E-posta", lead.email],
    ["Telefon", lead.phone ?? "—"],
    ["Kulüp / Şirket", lead.company ?? "—"],
    ["Konu", service],
    ["Araç / deneyim", lead.details ?? "—"],
    ["Dil", (lead.locale ?? "—").toUpperCase()],
  ];

  const text = [
    `Yeni bir iletişim talebi geldi.`,
    ``,
    ...fields.map(([k, v]) => `${k}: ${v}`),
    ``,
    `Mesaj:`,
    lead.message,
    ``,
    `Panelde aç: ${adminUrl}`,
  ].join("\n");

  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#0f172a;max-width:560px">
  <h2 style="margin:0 0 16px">Yeni iletişim talebi</h2>
  <table style="border-collapse:collapse;width:100%">${fields
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#64748b;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0">${esc(v)}</td></tr>`,
    )
    .join("")}</table>
  <p style="margin:20px 0 6px;color:#64748b">Mesaj</p>
  <div style="white-space:pre-wrap;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px">${esc(lead.message)}</div>
  <p style="margin-top:24px"><a href="${esc(adminUrl)}" style="background:#e10600;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">Panelde aç</a></p>
  <p style="color:#94a3b8;font-size:13px;margin-top:24px">Bu e-postayı yanıtlarsanız doğrudan ${esc(lead.email)} adresine gider.</p>
</div>`;

  await getTransport().sendMail({
    from: process.env.SMTP_FROM,
    to: notify_email,
    replyTo: { name: lead.name, address: lead.email },
    subject: `Yeni talep: ${lead.name} – ${service}`,
    text,
    html,
  });
}

/** Sends a test message; returns an error message on failure. */
export async function sendTestEmail(to: string): Promise<string | null> {
  if (!smtpConfigured()) return "SMTP ayarlı değil (SMTP_HOST ve SMTP_FROM ortam değişkenleri gerekli).";
  try {
    await getTransport().sendMail({
      from: process.env.SMTP_FROM,
      to,
      subject: `${site.name} – test e-postası`,
      text: "SMTP ayarlarınız çalışıyor. Yeni talepler bu adrese bildirilecek.",
    });
    return null;
  } catch (err) {
    console.error("[mail] test failed", err);
    return `Gönderilemedi: ${(err as Error).message}`;
  }
}
