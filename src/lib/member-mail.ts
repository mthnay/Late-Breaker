import "server-only";
import type { Locale } from "@/i18n/config";
import { esc, sendMail, smtpConfigured } from "./mailer";
import { site } from "./site";

type Kind = "verify" | "reset" | "email";

const COPY: Record<Locale, Record<Kind, { subject: string; intro: string; button: string; expires: string; ignore: string }>> = {
  tr: {
    verify: {
      subject: "E-posta adresini doğrula",
      intro: `${site.name} üyeliğin oluşturuldu. Adresinin sana ait olduğunu doğrulamak için aşağıdaki düğmeye bas.`,
      button: "Adresimi doğrula",
      expires: "Bağlantı 3 gün geçerlidir.",
      ignore: "Bu hesabı sen açmadıysan e-postayı yok sayabilirsin.",
    },
    reset: {
      subject: "Şifre sıfırlama",
      intro: `${site.name} hesabın için şifre sıfırlama istendi. Yeni şifreni belirlemek için aşağıdaki düğmeye bas.`,
      button: "Yeni şifre belirle",
      expires: "Bağlantı 1 saat geçerlidir ve bir kez kullanılabilir.",
      ignore: "Bu isteği sen yapmadıysan e-postayı yok say; şifren değişmez.",
    },
    email: {
      subject: "Yeni e-posta adresini doğrula",
      intro: `${site.name} hesabının e-posta adresini bu adresle değiştirmek istedin. Onaylamak için aşağıdaki düğmeye bas.`,
      button: "Yeni adresimi onayla",
      expires: "Bağlantı 24 saat geçerlidir.",
      ignore: "Bu isteği sen yapmadıysan e-postayı yok say; hesabın eski adresle kalır.",
    },
  },
  en: {
    verify: {
      subject: "Verify your e-mail address",
      intro: `Your ${site.name} account is ready. Press the button below to confirm this address is yours.`,
      button: "Verify my address",
      expires: "The link works for 3 days.",
      ignore: "If you didn't create this account, just ignore this e-mail.",
    },
    reset: {
      subject: "Reset your password",
      intro: `Someone asked to reset the password of your ${site.name} account. Press the button below to choose a new one.`,
      button: "Choose a new password",
      expires: "The link works for 1 hour, once.",
      ignore: "If you didn't ask for this, ignore this e-mail; your password stays the same.",
    },
    email: {
      subject: "Confirm your new e-mail address",
      intro: `You asked to change the e-mail address of your ${site.name} account to this one. Press the button below to confirm.`,
      button: "Confirm my new address",
      expires: "The link works for 24 hours.",
      ignore: "If you didn't ask for this, ignore this e-mail; the account keeps its old address.",
    },
  },
};

const PATH: Record<Kind, string> = { verify: "account/verify", reset: "account/reset", email: "account/verify" };

/** Sends a one-time account link. Returns false when SMTP is not configured or sending failed. */
export async function sendMemberMail(kind: Kind, to: string, locale: Locale, token: string) {
  if (!smtpConfigured()) {
    console.warn(`[members] SMTP is not configured: ${kind} e-mail not sent`);
    return false;
  }
  const c = COPY[locale][kind];
  const link = `${site.url.replace(/\/$/, "")}/${locale}/${PATH[kind]}?token=${token}`;
  const text = [c.intro, "", `${c.button}: ${link}`, "", c.expires, c.ignore, "", site.name].join("\n");
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#0f172a;max-width:560px">
  <p>${esc(c.intro)}</p>
  <p style="margin:24px 0"><a href="${esc(link)}" style="background:#e10600;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">${esc(c.button)}</a></p>
  <p style="color:#64748b">${esc(c.expires)}</p>
  <p style="color:#94a3b8;font-size:13px;margin-top:24px">${esc(c.ignore)}<br>${esc(site.name)}</p>
</div>`;
  try {
    await sendMail({ to, subject: c.subject, text, html });
    return true;
  } catch (err) {
    console.error(`[members] ${kind} e-mail failed`, err);
    return false;
  }
}
