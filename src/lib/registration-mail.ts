import "server-only";
import { esc, sendMail, smtpConfigured } from "./mailer";
import type { Registration, RegStatus } from "./registrations";
import { query } from "./db";
import { getSettingsFresh } from "./settings";
import { formatIban } from "./settings-schema";
import { site } from "./site";

/* E-mails about registrations. All are skipped quietly when SMTP is not configured. */

const base = () => site.url.replace(/\/$/, "");
const money = (n: number, locale: string) => `${new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-GB").format(n)} ₺`;
const when = (d: Date, locale: string) =>
  new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Istanbul" }).format(d);

type Kind = "received" | RegStatus;

const COPY = {
  tr: {
    subject: {
      received: "Kaydınız alındı",
      pending: "Kaydınız ödeme bekliyor",
      paid: "Kaydınız onaylandı",
      waitlist: "Bekleme listesindesiniz",
      cancelled: "Kaydınız iptal edildi",
    },
    intro: {
      received: "Kaydınızı aldık. Yerinizin kesinleşmesi için aşağıdaki hesaba ödeme yapmanız yeterli.",
      pending: "Bekleme listesinden yer açıldı! Yerinizin kesinleşmesi için aşağıdaki hesaba ödeme yapın.",
      paid: "Kaydınız onaylandı. Pistte görüşmek üzere!",
      waitlist: "Etkinlik şu an dolu, sizi bekleme listesine aldık. Yer açılırsa e-postayla haber vereceğiz.",
      cancelled: "Kaydınız iptal edildi. Bir yanlışlık olduğunu düşünüyorsanız bu e-postayı yanıtlayın.",
    },
    event: "Etkinlik",
    date: "Tarih",
    code: "Kayıt kodu",
    amount: "Tutar",
    holder: "Hesap sahibi",
    bank: "Banka",
    iban: "IBAN",
    desc: "Açıklama",
    descText: (code: string) => `${code} (açıklamaya mutlaka yazın)`,
    deadline: (days: string) => `Lütfen ödemeyi ${days} gün içinde yapın; süre içinde ödenmeyen kayıtlar iptal edilebilir.`,
    status: "Kaydınızın durumunu görmek için",
    open: "Kaydımı görüntüle",
    reply: "Sorularınız için bu e-postayı yanıtlayabilirsiniz.",
  },
  en: {
    subject: {
      received: "We've got your registration",
      pending: "Your registration is awaiting payment",
      paid: "Your registration is confirmed",
      waitlist: "You're on the waitlist",
      cancelled: "Your registration was cancelled",
    },
    intro: {
      received: "We've received your registration. To secure your place, please make a bank transfer to the account below.",
      pending: "A place has opened up! To secure it, please make a bank transfer to the account below.",
      paid: "Your registration is confirmed. See you on track!",
      waitlist: "The event is full right now, so you're on the waitlist. We'll e-mail you if a place opens up.",
      cancelled: "Your registration has been cancelled. If you think this is a mistake, just reply to this e-mail.",
    },
    event: "Event",
    date: "Date",
    code: "Registration code",
    amount: "Amount",
    holder: "Account holder",
    bank: "Bank",
    iban: "IBAN",
    desc: "Reference",
    descText: (code: string) => `${code} (please include it)`,
    deadline: (days: string) => `Please pay within ${days} days; unpaid registrations may be cancelled.`,
    status: "To check your registration",
    open: "View my registration",
    reply: "Reply to this e-mail with any questions.",
  },
} as const;

/** Tells the participant what happened: received, or the status the admin just set. */
export async function sendRegistrationMail(reg: Registration, kind: Kind) {
  if (!smtpConfigured()) return;
  const locale = reg.locale === "en" ? "en" : "tr";
  const c = COPY[locale];
  const [settings, { rows }] = await Promise.all([
    getSettingsFresh(),
    query<{ title: string; starts_at: Date }>(`SELECT title_${locale} AS title, starts_at FROM events WHERE id = $1`, [reg.event_id]),
  ]);
  const event = rows[0];
  if (!event) return;

  // "received" for a free event means it was confirmed at once; on the waitlist it means just that.
  const effective: Kind = kind === "received" ? (reg.status === "pending" ? "received" : reg.status) : kind;
  const needsPayment = (effective === "received" || effective === "pending") && !!reg.amount;

  const rowsList: [string, string][] = [
    [c.event, event.title],
    [c.date, when(event.starts_at, locale)],
    [c.code, reg.code],
  ];
  if (reg.amount) rowsList.push([c.amount, money(reg.amount, locale)]);
  const bank: [string, string][] = needsPayment
    ? ([
        [c.holder, settings.bank_holder],
        [c.bank, settings.bank_name],
        [c.iban, formatIban(settings.bank_iban)],
        [c.desc, c.descText(reg.code)],
      ] as [string, string][]).filter(([, v]) => v)
    : [];
  const link = `${base()}/${locale}/registration/${reg.token}`;
  const days = settings.payment_days || "3";

  const text = [
    `${reg.name},`,
    "",
    c.intro[effective],
    "",
    ...rowsList.map(([k, v]) => `${k}: ${v}`),
    ...(bank.length ? ["", ...bank.map(([k, v]) => `${k}: ${v}`), "", c.deadline(days)] : []),
    "",
    `${c.status}: ${link}`,
    "",
    c.reply,
    site.name,
  ].join("\n");

  const table = (list: [string, string][]) =>
    `<table style="border-collapse:collapse;width:100%">${list
      .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#64748b;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;font-weight:600">${esc(v)}</td></tr>`)
      .join("")}</table>`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#0f172a;max-width:560px">
  <p>${esc(reg.name)},</p>
  <p>${esc(c.intro[effective])}</p>
  ${table(rowsList)}
  ${bank.length ? `<div style="margin-top:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 16px">${table(bank)}</div><p style="color:#64748b">${esc(c.deadline(days))}</p>` : ""}
  <p style="margin-top:24px"><a href="${esc(link)}" style="background:#e10600;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">${esc(c.open)}</a></p>
  <p style="color:#94a3b8;font-size:13px;margin-top:24px">${esc(c.reply)}<br>${esc(site.name)}</p>
</div>`;

  try {
    await sendMail({
      to: reg.email,
      subject: `${c.subject[effective]} – ${event.title} (${reg.code})`,
      text,
      html,
      ...(settings.notify_email ? { replyTo: { name: site.name, address: settings.notify_email } } : {}),
    });
  } catch (err) {
    console.error("[mail] registration mail failed", err);
  }
}

/** Tells the site owner about a new registration. */
export async function notifyNewRegistration(reg: Registration) {
  if (!smtpConfigured()) return;
  const { notify_email } = await getSettingsFresh();
  if (!notify_email) return;
  const { rows } = await query<{ title: string }>("SELECT title_tr AS title FROM events WHERE id = $1", [reg.event_id]);
  const status = { pending: "ödeme bekliyor", paid: "onaylandı (ücretsiz)", waitlist: "bekleme listesi", cancelled: "iptal" }[reg.status];
  const url = `${base()}/admin/registrations?event=${reg.event_id}`;
  const fields: [string, string][] = [
    ["Etkinlik", rows[0]?.title ?? "—"],
    ["Kod", reg.code],
    ["Durum", status],
    ["Ad Soyad", reg.name],
    ["E-posta", reg.email],
    ["Telefon", reg.phone],
    ["Araç", reg.vehicle || "—"],
    ["Tutar", reg.amount ? money(reg.amount, "tr") : "Ücretsiz"],
  ];
  try {
    await sendMail({
      to: notify_email,
      replyTo: { name: reg.name, address: reg.email },
      subject: `Yeni kayıt: ${reg.name} – ${rows[0]?.title ?? ""} (${reg.code})`,
      text: [...fields.map(([k, v]) => `${k}: ${v}`), "", `Panelde aç: ${url}`].join("\n"),
      html: `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#0f172a;max-width:560px"><h2 style="margin:0 0 16px">Yeni kayıt</h2><table style="border-collapse:collapse">${fields
        .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#64748b">${esc(k)}</td><td style="padding:6px 0">${esc(v)}</td></tr>`)
        .join("")}</table><p style="margin-top:24px"><a href="${esc(url)}" style="background:#e10600;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">Panelde aç</a></p></div>`,
    });
  } catch (err) {
    console.error("[mail] registration notify failed", err);
  }
}
