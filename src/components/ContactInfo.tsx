import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getSettings } from "@/lib/settings";
import { SOCIAL_KEYS } from "@/lib/settings-schema";

const SOCIAL: Record<(typeof SOCIAL_KEYS)[number], { label: string; path: string }> = {
  instagram: {
    label: "Instagram",
    path: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM17.5 6.5h.01",
  },
  youtube: {
    label: "YouTube",
    path: "M21.6 8.2a2.8 2.8 0 0 0-2-2C17.9 5.8 12 5.8 12 5.8s-5.9 0-7.6.4a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 3.8 2.8 2.8 0 0 0 2 2c1.7.4 7.6.4 7.6.4s5.9 0 7.6-.4a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-3.8zM10 9.2v5.6l4.8-2.8z",
  },
  tiktok: { label: "TikTok", path: "M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.4 4.6 5 4.9" },
  x: { label: "X", path: "M4 4l16 16M20 4L4 20" },
  linkedin: { label: "LinkedIn", path: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z" },
};

export function SocialLinks({ settings }: { settings: Awaited<ReturnType<typeof getSettings>> }) {
  const links = SOCIAL_KEYS.filter((k) => settings[k]);
  if (links.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {links.map((k) => (
        <li key={k}>
          <a
            href={settings[k]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={SOCIAL[k].label}
            className="grid size-10 place-items-center bg-white/[0.06] text-white/70 ring-1 ring-white/10 transition duration-300 hover:-translate-y-0.5 hover:bg-brand-600 hover:text-white hover:ring-brand-600"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={SOCIAL[k].path} />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Contact details from site settings (contact page sidebar). Render inside <Suspense>. */
export default async function ContactInfo({ lang, t }: { lang: Locale; t: Dictionary["contact"] }) {
  const s = await getSettings();
  const hours = s[`hours_${lang}`] || t.hours;
  const telHref = (n: string) => `tel:${n.replace(/[^+0-9]/g, "")}`;
  const label = "text-xs font-semibold tracking-[0.2em] text-white/40 uppercase";

  return (
    <div className="space-y-6">
      {s.contact_email && (
        <div>
          <p className={label}>{t.emailLabel}</p>
          <a href={`mailto:${s.contact_email}`} className="mt-1 block text-lg font-semibold break-all text-white hover:text-brand-400">
            {s.contact_email}
          </a>
        </div>
      )}
      {s.phone && (
        <div>
          <p className={label}>{t.phoneLabel}</p>
          <a href={telHref(s.phone)} className="mt-1 block text-lg font-semibold text-white hover:text-brand-400">
            {s.phone}
          </a>
        </div>
      )}
      {s.address && (
        <div>
          <p className={label}>{t.addressLabel}</p>
          <p className="mt-1 whitespace-pre-line text-white/80">{s.address}</p>
        </div>
      )}
      <div>
        <p className={label}>{t.hoursLabel}</p>
        <p className="mt-1 text-white/80">{hours}</p>
      </div>
      {s.whatsapp && (
        <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn-race w-full bg-emerald-600 hover:bg-emerald-500">
          {t.whatsapp}
        </a>
      )}
      <SocialLinks settings={s} />
    </div>
  );
}
