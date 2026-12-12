"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LOCALE_COOKIE, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/tr";
import { site } from "@/lib/site";

type HeaderProps = { lang: Locale; nav: Dictionary["nav"] };

/** URL-aware header (active link, language switch keeps the current page). Render inside <Suspense>. */
export default function Header(props: HeaderProps) {
  return <HeaderView {...props} pathname={usePathname()} />;
}

/** Same header without URL data: used as the Suspense fallback in the static shell. */
export function HeaderFallback(props: HeaderProps) {
  return <HeaderView {...props} pathname={null} />;
}

function HeaderView({ lang, nav, pathname }: HeaderProps & { pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const other: Locale = lang === "tr" ? "en" : "tr";
  const switchHref = pathname?.replace(/^\/(tr|en)(?=\/|$)/, `/${other}`) || `/${other}`;

  const links = [
    { href: `/${lang}`, label: nav.home },
    { href: `/${lang}/services`, label: nav.services },
    { href: `/${lang}/projects`, label: nav.projects },
    { href: `/${lang}/about`, label: nav.about },
    { href: `/${lang}/contact`, label: nav.contact },
  ];
  const isActive = (href: string) =>
    pathname !== null && (href === `/${lang}` ? pathname === href : pathname.startsWith(href));

  const rememberLocale = () => {
    document.cookie = `${LOCALE_COOKIE}=${other}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href={`/${lang}`} className="flex items-center gap-2 font-semibold tracking-tight">
          <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">
            LB
          </span>
          {site.name}
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className="rounded-full px-3.5 py-2 text-sm text-slate-600 transition hover:text-slate-900 aria-[current=page]:bg-slate-100 aria-[current=page]:text-slate-900"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link href={switchHref} hrefLang={other} onClick={rememberLocale} className="btn text-slate-600 hover:text-slate-900">
            {nav.switchLanguage}
          </Link>
          <Link href={`/${lang}/contact`} className="btn-primary">
            {nav.cta}
          </Link>
        </div>

        <button
          type="button"
          className="btn-ghost px-3 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {nav.menu}
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" className="container-page flex flex-col gap-1 pb-4 md:hidden" aria-label="Mobile">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              aria-current={isActive(l.href) ? "page" : undefined}
              className="rounded-lg px-3 py-2.5 text-slate-700 aria-[current=page]:bg-slate-100"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href={switchHref}
            hrefLang={other}
            onClick={() => {
              rememberLocale();
              setOpen(false);
            }}
            className="rounded-lg px-3 py-2.5 text-slate-500"
          >
            {nav.switchLanguage}
          </Link>
        </nav>
      )}
    </header>
  );
}
