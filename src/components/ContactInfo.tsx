import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getSettings } from "@/lib/settings";
import { SOCIAL_KEYS } from "@/lib/settings-schema";

const SOCIAL: Record<(typeof SOCIAL_KEYS)[number], { label: string; path: string }> = {
  instagram: {
    label: "Instagram",
    path: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM17.5 6.5h.01",
  },
  linkedin: { label: "LinkedIn", path: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z" },
  x: { label: "X", path: "M4 4l16 16M20 4L4 20" },
  github: { label: "GitHub", path: "M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" },
};

export function SocialLinks({ settings }: { settings: Awaited<ReturnType<typeof getSettings>> }) {
  const links = SOCIAL_KEYS.filter((k) => settings[k]);
  if (links.length === 0) return null;
  return (
    <ul className="flex gap-2">
      {links.map((k) => (
        <li key={k}>
          <a
            href={settings[k]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={SOCIAL[k].label}
            className="grid size-9 place-items-center rounded-full bg-white text-slate-600 ring-1 ring-slate-200 transition hover:text-brand-600 hover:ring-brand-400"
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

  return (
    <div className="space-y-5">
      {s.contact_email && (
        <div>
          <p className="text-slate-500">{t.emailLabel}</p>
          <a href={`mailto:${s.contact_email}`} className="font-medium break-all text-brand-600 hover:text-brand-700">
            {s.contact_email}
          </a>
        </div>
      )}
      {s.phone && (
        <div>
          <p className="text-slate-500">{t.phoneLabel}</p>
          <a href={telHref(s.phone)} className="font-medium hover:text-brand-700">
            {s.phone}
          </a>
        </div>
      )}
      {s.address && (
        <div>
          <p className="text-slate-500">{t.addressLabel}</p>
          <p className="font-medium whitespace-pre-line">{s.address}</p>
        </div>
      )}
      <div>
        <p className="text-slate-500">{t.hoursLabel}</p>
        <p className="font-medium">{hours}</p>
      </div>
      {s.whatsapp && (
        <a
          href={`https://wa.me/${s.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn w-full bg-emerald-600 text-white hover:bg-emerald-700"
        >
          {t.whatsapp}
        </a>
      )}
      <SocialLinks settings={s} />
    </div>
  );
}
