import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { Suspense } from "react";
import "../globals.css";
import Footer from "@/components/Footer";
import Header, { HeaderFallback } from "@/components/Header";
import { PointerEffects, ScrollScenes, StartLights } from "@/components/motion";
import PageViewBeacon from "@/components/PageViewBeacon";
import { hasLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { site } from "@/lib/site";

const body = Barlow({ variable: "--font-body", subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"] });
const display = Barlow_Condensed({
  variable: "--font-display-face",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"],
  style: ["normal", "italic"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f4f6" },
    { media: "(prefers-color-scheme: dark)", color: "#060608" },
  ],
  colorScheme: "light dark",
};

/** Applies a saved theme choice before the first paint (no flash). Without one, the system setting is used. */
const THEME_SCRIPT = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

/** Start lights: first home-page visit of the session, only when motion is welcome. */
const INTRO_SCRIPT = `try{if(/^\\/(tr|en)\\/?$/.test(location.pathname)&&!sessionStorage.getItem("lb-intro")&&matchMedia("(prefers-reduced-motion: no-preference)").matches)document.documentElement.classList.add("intro")}catch(e){}`;

/**
 * Scroll reveal: adds "is-visible" to every [data-reveal] element as it scrolls into view.
 * Inline at the top of <body> so it runs while the HTML streams in, before React loads: content
 * in the first screen appears straight away instead of waiting for hydration (faster LCP).
 * The CSS only hides [data-reveal] when scripting is enabled.
 */
const REVEAL_SCRIPT = `(function(){if(!("IntersectionObserver"in window))return;var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("is-visible");io.unobserve(e.target)}})},{rootMargin:"0px 0px -8% 0px",threshold:0.08}),q=0;function scan(){q=0;document.querySelectorAll("[data-reveal]:not(.is-visible)").forEach(function(el){io.observe(el)})}new MutationObserver(function(){if(!q){q=1;requestAnimationFrame(scan)}}).observe(document.documentElement,{childList:true,subtree:true});scan()})()`;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    metadataBase: new URL(site.url),
    title: { default: dict.meta.title, template: `%s | ${site.name}` },
    description: dict.meta.description,
    openGraph: { title: dict.meta.title, description: dict.meta.description, locale: lang, type: "website", siteName: site.name },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    // suppressHydrationWarning: the theme script sets data-theme before React hydrates.
    <html lang={lang} className={`site ${body.variable} ${display.variable} h-full bg-ink antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT + INTRO_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-ink text-white">
        <script dangerouslySetInnerHTML={{ __html: REVEAL_SCRIPT }} />
        <Suspense fallback={<HeaderFallback lang={lang} nav={dict.nav} />}>
          <Header lang={lang} nav={dict.nav} />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer lang={lang} dict={dict} />
        <ScrollScenes />
        <Suspense fallback={null}>
          <PageViewBeacon />
        </Suspense>
        <PointerEffects />
        <StartLights />
      </body>
    </html>
  );
}
