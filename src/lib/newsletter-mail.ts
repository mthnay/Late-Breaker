import "server-only";
import { esc, sendMail, smtpConfigured } from "./mailer";
import { CONFIRM_DAYS } from "./newsletter";
import { site } from "./site";

const COPY = {
  tr: {
    subject: "Bülten aboneliğinizi onaylayın",
    intro: `${site.name} bültenine kaydolmak için bu adres kullanıldı. Aboneliği başlatmak için aşağıdaki düğmeye basın.`,
    button: "Aboneliğimi onayla",
    expires: `Bağlantı ${CONFIRM_DAYS} gün geçerlidir.`,
    ignore: "Bu isteği siz yapmadıysanız e-postayı yok sayın; onaylamadığınız sürece size bülten gönderilmez ve adresiniz silinir.",
  },
  en: {
    subject: "Please confirm your newsletter subscription",
    intro: `This address was used to sign up for the ${site.name} newsletter. Press the button below to start your subscription.`,
    button: "Confirm my subscription",
    expires: `The link works for ${CONFIRM_DAYS} days.`,
    ignore: "If you didn't ask for this, just ignore this e-mail: nothing is sent to you unless you confirm, and your address will be deleted.",
  },
} as const;

/** Sends the double opt-in link. Returns false when SMTP is not configured or sending failed. */
export async function sendNewsletterConfirmation(sub: { email: string; locale: "tr" | "en"; confirmToken: string }) {
  if (!smtpConfigured()) {
    console.warn("[newsletter] SMTP is not configured: confirmation e-mail not sent");
    return false;
  }
  const c = COPY[sub.locale];
  const link = `${site.url.replace(/\/$/, "")}/${sub.locale}/newsletter/confirm?token=${sub.confirmToken}`;
  const text = [c.intro, "", `${c.button}: ${link}`, "", c.expires, c.ignore, "", site.name].join("\n");
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#0f172a;max-width:560px">
  <p>${esc(c.intro)}</p>
  <p style="margin:24px 0"><a href="${esc(link)}" style="background:#e10600;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">${esc(c.button)}</a></p>
  <p style="color:#64748b">${esc(c.expires)}</p>
  <p style="color:#94a3b8;font-size:13px;margin-top:24px">${esc(c.ignore)}<br>${esc(site.name)}</p>
</div>`;
  try {
    await sendMail({ to: sub.email, subject: c.subject, text, html });
    return true;
  } catch (err) {
    console.error("[newsletter] confirmation e-mail failed", err);
    return false;
  }
}
