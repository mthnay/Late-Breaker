import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";

export default function CtaBanner({ lang, cta }: { lang: Locale; cta: Dictionary["cta"] }) {
  return (
    <section className="container-page py-20">
      <div className="relative overflow-hidden rounded-3xl bg-ink px-8 py-14 text-center text-white sm:px-16">
        <div aria-hidden className="absolute -top-24 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-brand-600/40 blur-3xl" />
        <h2 className="relative text-3xl font-semibold tracking-tight sm:text-4xl">{cta.title}</h2>
        <p className="relative mx-auto mt-4 max-w-xl text-slate-300">{cta.text}</p>
        <Link href={`/${lang}/contact`} className="btn-primary relative mt-8 bg-white text-ink hover:bg-brand-50">
          {cta.button}
        </Link>
      </div>
    </section>
  );
}
