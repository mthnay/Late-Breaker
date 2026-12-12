import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { site } from "@/lib/site";

async function currentYear() {
  "use cache";
  return new Date().getFullYear();
}

export default async function Footer({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="container-page flex flex-col gap-6 py-10 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
        <p>
          © {await currentYear()} {site.name}. {dict.footer.rights}
        </p>
        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer">
          <Link href={`/${lang}/services`} className="hover:text-slate-900">{dict.nav.services}</Link>
          <Link href={`/${lang}/about`} className="hover:text-slate-900">{dict.nav.about}</Link>
          <Link href={`/${lang}/contact`} className="hover:text-slate-900">{dict.nav.contact}</Link>
          <a href={`/api/services?lang=${lang}`} className="hover:text-slate-900">{dict.footer.api}</a>
          <a href={`mailto:${site.email}`} className="hover:text-slate-900">{site.email}</a>
        </nav>
      </div>
    </footer>
  );
}
