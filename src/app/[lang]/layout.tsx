import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { Suspense } from "react";
import "../globals.css";
import Footer from "@/components/Footer";
import Header, { HeaderFallback } from "@/components/Header";
import { RevealObserver } from "@/components/motion";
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

export const viewport: Viewport = { themeColor: "#060608", colorScheme: "dark" };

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
    <html lang={lang} className={`${body.variable} ${display.variable} h-full bg-ink antialiased`}>
      <body className="flex min-h-full flex-col bg-ink text-white">
        <Suspense fallback={<HeaderFallback lang={lang} nav={dict.nav} />}>
          <Header lang={lang} nav={dict.nav} />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer lang={lang} dict={dict} />
        <RevealObserver />
      </body>
    </html>
  );
}
