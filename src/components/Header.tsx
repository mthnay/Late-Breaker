"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LOCALE_COOKIE, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/tr";
import { SearchIcon, UserIcon } from "./icons";
import Logo from "./Logo";
import { MOTO_ENABLED } from "@/lib/features";

type HeaderProps = { lang: Locale; nav: Dictionary["nav"] };

/** URL-aware header (active link, language switch keeps the current page). Render inside <Suspense>. */
export default function Header(props: HeaderProps) {
  return <HeaderView {...props} pathname={usePathname()} />;
}

/** Same header without URL data: used as the Suspense fallback in the static shell. */
export function HeaderFallback(props: HeaderProps) {
  return <HeaderView {...props} pathname={null} />;
}

function HeaderView({
  lang,
  nav,
  pathname,
}: HeaderProps & { pathname: string | null }) {
  const [open, setOpen] = useState(false);
  // Stays true while the menu's closing animation runs, so the header keeps its solid background.
  const [menuShown, setMenuShown] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [away, setAway] = useState(false);
  const other: Locale = lang === "tr" ? "en" : "tr";
  const switchHref =
    pathname?.replace(/^\/(tr|en)(?=\/|$)/, `/${other}`) || `/${other}`;

  // Transparent over the hero, solid once the page scrolls. While reading down the page it
  // slides away; scrolling up brings it back.
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (Math.abs(y - lastY) < 8) return;
      setAway(y > lastY && y > 480);
      lastY = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Never while the menu is open or closing: a translated header would trap the fixed menu inside it.
  const hidden = away && !open && !menuShown;
  useEffect(() => {
    if (hidden) document.documentElement.dataset.headerHidden = "";
    else delete document.documentElement.dataset.headerHidden;
  }, [hidden]);

  // Close the mobile menu on navigation, and lock page scroll while it is open.
  const [seenPath, setSeenPath] = useState(pathname);
  if (pathname !== seenPath) {
    setSeenPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const t = setTimeout(() => setMenuShown(open), open ? 0 : 450);
    return () => {
      clearTimeout(t);
      document.documentElement.style.overflow = "";
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // F1 first; the team's own pages (calendar, results, team, academy) stay in the footer.
  const links = [
    { href: `/${lang}/f1`, label: nav.world },
    { href: `/${lang}/f1/weekend`, label: nav.weekend },
    { href: `/${lang}/f1/drivers`, label: nav.drivers },
    { href: `/${lang}/f1/circuits`, label: nav.circuits },
    { href: `/${lang}/news`, label: nav.news },
    { href: `/${lang}/series`, label: nav.series },
    ...(MOTO_ENABLED ? [{ href: `/${lang}/riders`, label: nav.riders }] : []),
    { href: `/${lang}/team`, label: nav.team },
  ];
  // The most specific link wins, so /f1/weekend lights up "Race week" and not "F1" as well.
  const isActive = (href: string) => {
    if (pathname === null || !(pathname === href || pathname.startsWith(`${href}/`))) return false;
    return !links.some((l) => l.href.length > href.length && (pathname === l.href || pathname.startsWith(`${l.href}/`)));
  };

  const rememberLocale = () => {
    document.cookie = `${LOCALE_COOKIE}=${other}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <header
      // Keyboard focus inside the header brings it back.
      onFocusCapture={() => setAway(false)}
      className={`fixed inset-x-0 top-0 z-50 transition-[translate,background-color,box-shadow] duration-500 ${hidden ? "-translate-y-full" : ""} ${
        // No backdrop-filter at all: blurring what scrolls under a fixed bar costs a repaint every frame on phones.
        open || menuShown
          ? "bg-ink"
          : scrolled
            ? "bg-ink/95 shadow-[0_1px_0_rgb(255_255_255/0.06)]"
            : "bg-gradient-to-b from-ink/80 to-transparent"
      }`}
    >
      <div
        className={`container-page relative z-10 flex items-center justify-between gap-4 transition-[height] duration-500 ${scrolled ? "h-16" : "h-20"}`}
      >
        <Link href={`/${lang}`} aria-label="Late Breaker">
          <Logo />
        </Link>

        <nav className="hidden items-center xl:flex" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className="group relative px-3 py-2 font-display text-[15px] font-bold tracking-[0.1em] whitespace-nowrap text-white/70 uppercase 2xl:px-4 italic transition hover:text-white aria-[current=page]:text-white"
            >
              {l.label}
              <span className="absolute inset-x-3 -bottom-0.5 2xl:inset-x-4 h-0.5 origin-left scale-x-0 -skew-x-12 bg-brand-600 transition-transform duration-300 group-hover:scale-x-100 group-aria-[current=page]:scale-x-100" />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 xl:gap-3">
          <Link
            href={`/${lang}/search`}
            aria-label={nav.search}
            title={nav.search}
            aria-current={isActive(`/${lang}/search`) ? "page" : undefined}
            className="grid size-11 place-items-center text-white/70 transition hover:text-white aria-[current=page]:text-brand-500"
          >
            <SearchIcon />
          </Link>
          <Link
            href={`/${lang}/account`}
            aria-label={nav.account}
            title={nav.account}
            aria-current={pathname?.startsWith(`/${lang}/account`) ? "page" : undefined}
            className="grid size-11 place-items-center text-white/70 transition hover:text-white aria-[current=page]:text-brand-500"
          >
            <UserIcon />
          </Link>
          <div className="hidden items-center gap-3 xl:flex">
            <Link
              href={switchHref}
              hrefLang={other}
              onClick={rememberLocale}
              aria-label={nav.switchLanguageLabel}
              className="px-3 py-2 font-display text-sm font-bold tracking-widest text-white/60 italic transition hover:text-white"
            >
              {nav.switchLanguage}
            </Link>
                        <a
              href={`/${lang}/newsletter`}
              className="btn-race px-6 py-2.5 text-sm whitespace-nowrap"
            >
              {nav.cta}
            </a>
          </div>

          <button
            type="button"
            className="grid size-11 place-items-center xl:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? nav.close : nav.menu}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="relative block h-3.5 w-7" aria-hidden>
              <span
                className={`absolute left-0 h-0.5 w-7 bg-white transition duration-300 ${open ? "top-1.5 rotate-45" : "top-0"}`}
              />
              <span
                className={`absolute top-1.5 left-2 h-0.5 w-5 bg-brand-500 transition duration-300 ${open ? "opacity-0" : ""}`}
              />
              <span
                className={`absolute left-0 h-0.5 w-7 bg-white transition duration-300 ${open ? "top-1.5 -rotate-45" : "top-3"}`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Mobile: full-screen menu */}
      <nav
        id="mobile-nav"
        aria-label="Mobile"
        data-open={open ? "" : undefined}
        inert={!open}
        className="mobile-nav fixed inset-0 flex h-dvh flex-col bg-ink px-5 pt-24 pb-8 xl:hidden"
      >
        <div
          className="carbon pointer-events-none absolute inset-0 opacity-60"
          aria-hidden
        />
        <ul className="relative flex-1 space-y-1">
          {links.map((l, i) => (
            <li
              key={l.href}
              className={open ? "animate-rise" : ""}
              style={{ animationDelay: `${60 + i * 50}ms` }}
            >
              <Link
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(l.href) ? "page" : undefined}
                className="display flex items-baseline gap-4 py-2 text-5xl text-white/85 aria-[current=page]:text-brand-500"
              >
                <span className="text-sm text-white/30">0{i + 1}</span>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <Link
            href={switchHref}
            hrefLang={other}
            onClick={() => {
              rememberLocale();
              setOpen(false);
            }}
            className="font-display text-lg font-bold tracking-widest text-white/60 italic"
          >
            {nav.switchLanguageLabel}
          </Link>
          <Link
            href={`/${lang}/account`}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 font-display text-lg font-bold tracking-widest text-white/60 uppercase italic"
          >
            <UserIcon className="size-5" /> {nav.account}
          </Link>
          <a
            href={`/${lang}/newsletter`}
            onClick={() => setOpen(false)}
            className="btn-race"
          >
            {nav.cta}
          </a>
        </div>
      </nav>
      {/* Page scroll progress (set by ScrollScenes) */}
      <span
        aria-hidden
        data-page-progress
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gradient-to-r from-brand-700 to-brand-500"
        style={{ transform: "scaleX(var(--page-p, 0))" }}
      />
    </header>
  );
}
