import "server-only";
import type { Locale } from "@/i18n/config";
import { query, withTransaction } from "./db";
import { campaignEmail } from "./email-render";
import { sendMail, smtpConfigured } from "./mailer";
import { site } from "./site";

/**
 * E-mails written in the panel and sent to one audience (db/migrations/022_admin_tools.sql).
 * Sending freezes the recipient list, then goes through it in small steps; an interrupted send
 * (restart, deploy) is picked up again by the hourly jobs. Each address gets the message once.
 */

export const AUDIENCES = ["newsletter", "race_alerts", "partners", "members"] as const;
export type Audience = (typeof AUDIENCES)[number];
export const isAudience = (v: unknown): v is Audience => AUDIENCES.includes(v as Audience);

export const AUDIENCE_INFO: Record<Audience, { label: string; note: string }> = {
  newsletter: { label: "Bülten aboneleri", note: "Onaylı bülten aboneleri (bülten izni veren doğrulanmış üyeler dahil). Her e-postada kişisel abonelikten çıkma bağlantısı olur." },
  race_alerts: { label: "Yarış hatırlatması izni veren üyeler", note: "Adresini doğrulamış ve yarış hatırlatmalarına izin vermiş üyeler." },
  partners: { label: "Sponsor fırsatları izni veren üyeler", note: "Adresini doğrulamış ve sponsor / iş ortağı fırsatlarına izin vermiş üyeler. Adresler sponsorlarla paylaşılmaz." },
  members: {
    label: "Tüm doğrulanmış üyeler (hizmet duyurusu)",
    note: "İzinden bağımsız olarak tüm doğrulanmış üyeler. Yalnızca hesap ve hizmetle ilgili zorunlu duyurular için kullanın; tanıtım ya da kampanya içeriği göndermeyin.",
  },
};

/** Label and badge colours per status, for the panel. */
export const CAMPAIGN_STATUS: Record<string, [string, string]> = {
  draft: ["Taslak", "bg-slate-100 text-slate-700 ring-slate-200"],
  sending: ["Gönderiliyor", "bg-amber-50 text-amber-800 ring-amber-200"],
  sent: ["Gönderildi", "bg-emerald-50 text-emerald-800 ring-emerald-200"],
  cancelled: ["Durduruldu", "bg-red-50 text-red-800 ring-red-200"],
};

const FOOTER: Record<Audience, Record<Locale, { reason: string; optOut: string }>> = {
  newsletter: {
    tr: { reason: `Bu e-postayı ${site.name} bültenine abone olduğunuz için aldınız.`, optOut: "Abonelikten çık" },
    en: { reason: `You get this e-mail because you subscribed to the ${site.name} newsletter.`, optOut: "Unsubscribe" },
  },
  race_alerts: {
    tr: { reason: `Bu e-postayı ${site.name} hesabınızda yarış hatırlatmalarına izin verdiğiniz için aldınız.`, optOut: "İzinlerimi yönet" },
    en: { reason: `You get this e-mail because you allowed race reminders in your ${site.name} account.`, optOut: "Manage my permissions" },
  },
  partners: {
    tr: { reason: `Bu e-postayı ${site.name} hesabınızda sponsor fırsatlarına izin verdiğiniz için aldınız. Adresiniz sponsorlarla paylaşılmaz.`, optOut: "İzinlerimi yönet" },
    en: { reason: `You get this e-mail because you allowed sponsor offers in your ${site.name} account. Your address is never shared with sponsors.`, optOut: "Manage my permissions" },
  },
  members: {
    tr: { reason: `Bu e-posta ${site.name} üyeliğinizle ilgili bir hizmet duyurusudur.`, optOut: "Hesabım" },
    en: { reason: `This is a service message about your ${site.name} membership.`, optOut: "My account" },
  },
};

const base = () => site.url.replace(/\/$/, "");

export type CampaignRow = {
  id: number;
  audience: Audience;
  subject_tr: string;
  subject_en: string;
  body_tr: string;
  body_en: string;
  status: "draft" | "sending" | "sent" | "cancelled";
  created_by: string;
  created_at: Date;
  updated_at: Date;
  started_at: Date | null;
  finished_at: Date | null;
};
export type CampaignInput = Pick<CampaignRow, "audience" | "subject_tr" | "subject_en" | "body_tr" | "body_en">;
export type CampaignCounts = { total: number; sent: number; failed: number; pending: number };

export async function listCampaigns() {
  const { rows } = await query<CampaignRow & CampaignCounts>(
    `SELECT c.*,
            count(r.*)::int AS total,
            count(r.*) FILTER (WHERE r.status = 'sent')::int AS sent,
            count(r.*) FILTER (WHERE r.status = 'failed')::int AS failed,
            count(r.*) FILTER (WHERE r.status = 'pending')::int AS pending
       FROM email_campaigns c LEFT JOIN email_campaign_recipients r ON r.campaign_id = c.id
      GROUP BY c.id ORDER BY c.created_at DESC`,
  );
  return rows;
}

export async function getCampaign(id: number) {
  if (!Number.isInteger(id)) return null;
  const { rows } = await query<CampaignRow>("SELECT * FROM email_campaigns WHERE id = $1", [id]);
  return rows[0] ?? null;
}

export async function campaignCounts(id: number): Promise<CampaignCounts> {
  const { rows } = await query<CampaignCounts>(
    `SELECT count(*)::int AS total,
            count(*) FILTER (WHERE status = 'sent')::int AS sent,
            count(*) FILTER (WHERE status = 'failed')::int AS failed,
            count(*) FILTER (WHERE status = 'pending')::int AS pending
       FROM email_campaign_recipients WHERE campaign_id = $1`,
    [id],
  );
  return rows[0];
}

export async function failedRecipients(id: number) {
  const { rows } = await query<{ email: string; error: string }>(
    "SELECT email, error FROM email_campaign_recipients WHERE campaign_id = $1 AND status = 'failed' ORDER BY email LIMIT 200",
    [id],
  );
  return rows;
}

export async function createCampaign(input: CampaignInput, by: string) {
  const { rows } = await query<{ id: number }>(
    `INSERT INTO email_campaigns (audience, subject_tr, subject_en, body_tr, body_en, created_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [input.audience, input.subject_tr, input.subject_en, input.body_tr, input.body_en, by],
  );
  return rows[0].id;
}

/** Only drafts can be edited. Returns false otherwise. */
export async function updateCampaign(id: number, input: CampaignInput) {
  const r = await query(
    `UPDATE email_campaigns SET audience = $2, subject_tr = $3, subject_en = $4, body_tr = $5, body_en = $6, updated_at = now()
      WHERE id = $1 AND status = 'draft'`,
    [id, input.audience, input.subject_tr, input.subject_en, input.body_tr, input.body_en],
  );
  return (r.rowCount ?? 0) > 0;
}

export async function deleteDraft(id: number) {
  await query("DELETE FROM email_campaigns WHERE id = $1 AND status = 'draft'", [id]);
}

/* ---------- Audiences ---------- */

type Recipient = { email: string; locale: Locale; opt_out_url: string };

async function recipientsOf(audience: Audience): Promise<Recipient[]> {
  if (audience === "newsletter") {
    const { rows } = await query<{ email: string; locale: Locale; token: string }>(
      "SELECT email, locale, token FROM newsletter_subscribers WHERE confirmed_at IS NOT NULL ORDER BY id",
    );
    return rows.map((r) => ({ email: r.email, locale: r.locale, opt_out_url: `${base()}/${r.locale}/newsletter?token=${r.token}` }));
  }
  const flag = audience === "race_alerts" ? "AND mkt_race_alerts" : audience === "partners" ? "AND mkt_partners" : "";
  const { rows } = await query<{ email: string; locale: Locale }>(
    `SELECT email, locale FROM members WHERE email_verified_at IS NOT NULL ${flag} ORDER BY id`,
  );
  return rows.map((r) => ({ email: r.email, locale: r.locale, opt_out_url: `${base()}/${r.locale}/account/${audience === "members" ? "" : "settings"}`.replace(/\/$/, "") }));
}

export async function audienceSizes(): Promise<Record<Audience, number>> {
  const { rows } = await query<Record<Audience, number>>(
    `SELECT (SELECT count(*)::int FROM newsletter_subscribers WHERE confirmed_at IS NOT NULL) AS newsletter,
            (SELECT count(*)::int FROM members WHERE email_verified_at IS NOT NULL AND mkt_race_alerts) AS race_alerts,
            (SELECT count(*)::int FROM members WHERE email_verified_at IS NOT NULL AND mkt_partners) AS partners,
            (SELECT count(*)::int FROM members WHERE email_verified_at IS NOT NULL) AS members`,
  );
  return rows[0];
}

/* ---------- Building and sending ---------- */

function message(c: CampaignRow, r: Pick<Recipient, "locale" | "opt_out_url">) {
  const en = r.locale === "en" && c.subject_en.trim() && c.body_en.trim();
  const subject = en ? c.subject_en : c.subject_tr;
  const body = en ? c.body_en : c.body_tr;
  const f = FOOTER[c.audience][en ? "en" : "tr"];
  const { html, text } = campaignEmail(subject, body, { siteName: site.name, siteUrl: base(), optOutUrl: r.opt_out_url, optOutLabel: f.optOut, reason: f.reason });
  // One-click unsubscribe headers (RFC 8058) only where the link really unsubscribes.
  const headers: Record<string, string> = c.audience === "newsletter" ? { "List-Unsubscribe": `<${r.opt_out_url}>` } : {};
  return { subject, html, text, headers };
}

/** HTML of the message as a recipient in this language sees it (for the panel preview). */
export function previewHtml(c: CampaignRow, locale: Locale) {
  return message(c, { locale, opt_out_url: `${base()}/${locale}/newsletter?token=…` }).html;
}

/** Sends one copy to the given address, marked as a test. */
export async function sendTest(c: CampaignRow, to: string, locale: Locale) {
  const m = message(c, { locale, opt_out_url: `${base()}/${locale}/account/settings` });
  await sendMail({ to, subject: `[Deneme] ${m.subject}`, html: m.html, text: m.text });
}

/** Freezes the recipient list and marks the campaign as sending. Returns how many will get it, or null if not a draft. */
export async function startCampaign(id: number): Promise<number | null> {
  return withTransaction(async (q) => {
    const { rows } = await q("SELECT audience FROM email_campaigns WHERE id = $1 AND status = 'draft' FOR UPDATE", [id]);
    if (!rows[0]) return null;
    const list = await recipientsOf(rows[0].audience as Audience);
    for (let i = 0; i < list.length; i += 500) {
      const part = list.slice(i, i + 500);
      await q(
        `INSERT INTO email_campaign_recipients (campaign_id, email, locale, opt_out_url)
         SELECT $1, * FROM unnest($2::text[], $3::text[], $4::text[]) ON CONFLICT DO NOTHING`,
        [id, part.map((r) => r.email), part.map((r) => r.locale), part.map((r) => r.opt_out_url)],
      );
    }
    await q("UPDATE email_campaigns SET status = 'sending', started_at = now(), updated_at = now() WHERE id = $1", [id]);
    return list.length;
  });
}

export async function cancelCampaign(id: number) {
  await query("UPDATE email_campaigns SET status = 'cancelled', finished_at = now(), updated_at = now() WHERE id = $1 AND status = 'sending'", [id]);
}

const PAUSE_MS = 250; // about 4 messages a second: gentle on small SMTP plans
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const running = new Set<number>();

/** Works through the pending recipients for up to `budgetMs`. Safe to call twice: rows are claimed one batch at a time. */
export async function processCampaign(id: number, budgetMs = 10 * 60_000) {
  if (running.has(id) || !smtpConfigured()) return;
  running.add(id);
  const until = Date.now() + budgetMs;
  try {
    while (Date.now() < until) {
      const c = await getCampaign(id);
      if (!c || c.status !== "sending") return;
      const { rows } = await query<{ id: number; email: string; locale: Locale; opt_out_url: string }>(
        `SELECT id, email, locale, opt_out_url FROM email_campaign_recipients
          WHERE campaign_id = $1 AND status = 'pending' ORDER BY id LIMIT 20`,
        [id],
      );
      if (!rows.length) {
        await query("UPDATE email_campaigns SET status = 'sent', finished_at = now(), updated_at = now() WHERE id = $1 AND status = 'sending'", [id]);
        return;
      }
      for (const r of rows) {
        const m = message(c, r);
        try {
          await sendMail({ to: r.email, subject: m.subject, html: m.html, text: m.text, headers: m.headers });
          await query("UPDATE email_campaign_recipients SET status = 'sent', sent_at = now() WHERE id = $1", [r.id]);
        } catch (err) {
          await query("UPDATE email_campaign_recipients SET status = 'failed', error = $2 WHERE id = $1", [r.id, String((err as Error).message ?? err).slice(0, 300)]);
        }
        await sleep(PAUSE_MS);
      }
    }
  } finally {
    running.delete(id);
  }
}

/** For the hourly jobs: continue any send that was interrupted. */
export async function resumeCampaigns() {
  const { rows } = await query<{ id: number }>("SELECT id FROM email_campaigns WHERE status = 'sending' ORDER BY id");
  for (const r of rows) await processCampaign(r.id, 50 * 60_000);
  return rows.length;
}
