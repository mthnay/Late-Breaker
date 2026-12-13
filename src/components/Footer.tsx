import Link from "next/link";
import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getSettings } from "@/lib/settings";
import { site } from "@/lib/site";
import { SocialLinks } from "./ContactInfo";
import Logo from "./Logo";
import NewsletterForm from "./NewsletterForm";
import { MOTO_ENABLED } from "@/lib/features";
import { WinkLink } from "./corner";
import { PaperPeekSlot } from "./paper";
import { TeamPickerButton } from "./team-picker";

async function currentYear() {
  "use cache";
  return new Date().getFullYear();
}

async function FooterContact({ title }: { title: string }) {
  const s = await getSettings();
  return (
    <div>
      <h2 className="eyebrow">{title}</h2>
      <ul className="mt-5 space-y-2">
        {s.contact_email && (
          <li>
            <a href={`mailto:${s.contact_email}`} className="break-all hover:text-white">
              {s.contact_email}
            </a>
          </li>
        )}
        {s.phone && (
          <li>
            <a href={`tel:${s.phone.replace(/[^+0-9]/g, "")}`} className="hover:text-white">
              {s.phone}
            </a>
          </li>
        )}
      </ul>
      <div className="mt-5">
        <SocialLinks settings={s} />
      </div>
    </div>
  );
}

export default async function Footer({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const f = dict.footer;
  const n = dict.nav;
  const link = "transition hover:text-white";
  const pages: [string, string][] = [
    ["f1", n.world],
    ["f1/weekend", n.weekend],
    ["calendar", n.calendar],
    ["results", n.results],
    ["team", n.team],
    ...(MOTO_ENABLED ? ([["riders", n.riders]] as [string, string][]) : []),
    ["athletes", n.athletes],
    ["series", n.series],
    ["turkiye", dict.turkish.title],
    ["gallery", n.gallery],
    ["partners", n.partners],
    ["academy", n.academy],
    ["news", n.news],
    ["contact", n.contact],
  ];

  return (
    <footer data-scroll="enter" className="relative overflow-hidden border-t border-white/[0.06] bg-carbon-950 text-sm text-white/55">
      {/* Giant outlined name; fills with red as the footer comes into view */}
      <p aria-hidden className="display text-outline pointer-events-none absolute -bottom-[0.18em] left-1/2 -translate-x-1/2 text-[22vw] whitespace-nowrap select-none">
        Late Breaker
      </p>
      <p aria-hidden className="footer-fill display pointer-events-none absolute -bottom-[0.18em] left-1/2 -translate-x-1/2 text-[22vw] whitespace-nowrap text-brand-600/20 select-none">
        Late Breaker
      </p>
      <div className="h-1.5 w-full checker text-white/10" aria-hidden />
      <div className="container-page relative grid items-center gap-8 border-b border-white/[0.06] py-12 lg:grid-cols-[1fr_minmax(0,32rem)]">
        <div>
          <h2 className="display text-4xl text-white sm:text-5xl">{dict.newsletter.title}</h2>
          <p className="mt-3 max-w-xl leading-6">{dict.newsletter.text}</p>
        </div>
        <NewsletterForm lang={lang} t={dict.newsletter} />
      </div>
      <div className="container-page relative grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-xs leading-6">{f.tagline}</p>
          <TeamPickerButton className="mt-6 inline-flex items-center gap-2 border border-white/10 px-4 py-2 text-xs font-bold tracking-[0.16em] text-white/60 uppercase transition hover:border-white/30 hover:text-white">
            {dict.teamPicker.button}
          </TeamPickerButton>
        </div>
        <nav aria-label={f.pages}>
          <h2 className="eyebrow">{f.pages}</h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 lg:grid-cols-1">
            {pages.map(([href, label]) => (
              <li key={href}>
                <Link href={`/${lang}/${href}`} className={link}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={f.legal}>
          <h2 className="eyebrow">{f.legal}</h2>
          <ul className="mt-5 space-y-2">
            <li>
              <Link href={`/${lang}/privacy`} className={link}>
                {f.privacy}
              </Link>
            </li>
            <li>
              <Link href={`/${lang}/cookies`} className={link}>
                {f.cookies}
              </Link>
            </li>
            <li>
              <a href={`/api/services?lang=${lang}`} className={link}>
                {f.api}
              </a>
            </li>
          </ul>
        </nav>
        <Suspense fallback={null}>
          <FooterContact title={f.contactTitle} />
        </Suspense>
      </div>
      <div className="container-page relative z-10 flex h-0 justify-end">
        <div className="absolute right-5 bottom-0 sm:right-8">
          <Suspense fallback={null}>
            <PaperPeekSlot lang={lang} dict={dict} />
          </Suspense>
        </div>
      </div>
      <div className="relative border-t border-white/[0.06]">
        <div className="container-page flex items-center justify-between gap-4 py-6">
          <p className="text-xs tracking-wide">
            © {await currentYear()} {site.name}. {f.rights}
          </p>
          <WinkLink href={`/${lang}/f1/gossip`} label={dict.gossip.label} className="text-white/30 transition hover:text-amber-300" />
        </div>
      </div>
    </footer>
  );
}
