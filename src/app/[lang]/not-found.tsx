import Link from "next/link";
import { lang as getLang } from "next/root-params";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export default async function NotFound() {
  const raw = await getLang();
  const lang = hasLocale(raw) ? raw : defaultLocale;
  const dict = await getDictionary(lang);
  return (
    <section className="container-page py-32 text-center">
      <p className="font-mono text-sm text-brand-600">404</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">{dict.notFound.title}</h1>
      <p className="mt-4 text-slate-600">{dict.notFound.text}</p>
      <Link href={`/${lang}`} className="btn-primary mt-8">
        {dict.notFound.back}
      </Link>
    </section>
  );
}
