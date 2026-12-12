import Link from "next/link";
import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getSettings } from "@/lib/settings";
import { site } from "@/lib/site";
import { SocialLinks } from "./ContactInfo";

async function currentYear() {
  "use cache";
  return new Date().getFullYear();
}

async function FooterContact({ title }: { title: string }) {
  const s = await getSettings();
  return (
    <div>
      <h2 className="font-semibold text-slate-900">{title}</h2>
      <ul className="mt-3 space-y-2">
        {s.contact_email && (
          <li>
            <a href={`mailto:${s.contact_email}`} className="break-all hover:text-slate-900">{s.contact_email}</a>
          </li>
        )}
        {s.phone && (
          <li>
            <a href={`tel:${s.phone.replace(/[^+0-9]/g, "")}`} className="hover:text-slate-900">{s.phone}</a>
          </li>
        )}
      </ul>
      <div className="mt-4">
        <SocialLinks settings={s} />
      </div>
    </div>
  );
}

export default async function Footer({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const f = dict.footer;
  const link = "hover:text-slate-900";
  return (
    <footer className="border-t border-slate-200 bg-slate-50 text-sm text-slate-600">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-semibold text-slate-900">{site.name}</p>
          <p className="mt-3 leading-6">{f.tagline}</p>
        </div>
        <nav aria-label={f.pages}>
          <h2 className="font-semibold text-slate-900">{f.pages}</h2>
          <ul className="mt-3 space-y-2">
            <li><Link href={`/${lang}/services`} className={link}>{dict.nav.services}</Link></li>
            <li><Link href={`/${lang}/projects`} className={link}>{dict.nav.projects}</Link></li>
            <li><Link href={`/${lang}/about`} className={link}>{dict.nav.about}</Link></li>
            <li><Link href={`/${lang}/contact`} className={link}>{dict.nav.contact}</Link></li>
          </ul>
        </nav>
        <nav aria-label={f.legal}>
          <h2 className="font-semibold text-slate-900">{f.legal}</h2>
          <ul className="mt-3 space-y-2">
            <li><Link href={`/${lang}/privacy`} className={link}>{f.privacy}</Link></li>
            <li><Link href={`/${lang}/cookies`} className={link}>{f.cookies}</Link></li>
            <li><a href={`/api/services?lang=${lang}`} className={link}>{f.api}</a></li>
          </ul>
        </nav>
        <Suspense fallback={null}>
          <FooterContact title={f.contactTitle} />
        </Suspense>
      </div>
      <div className="border-t border-slate-200">
        <p className="container-page py-5">
          © {await currentYear()} {site.name}. {f.rights}
        </p>
      </div>
    </footer>
  );
}
