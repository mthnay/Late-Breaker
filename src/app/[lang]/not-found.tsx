import Link from "next/link";
import { lang as getLang } from "next/root-params";
import { SpeedLines } from "@/components/race";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export default async function NotFound() {
  const raw = await getLang();
  const lang = hasLocale(raw) ? raw : defaultLocale;
  const dict = await getDictionary(lang);
  return (
    <section className="relative isolate grid min-h-[80svh] place-items-center overflow-hidden px-5 pt-24 text-center">
      <div className="carbon absolute inset-0 -z-10" aria-hidden />
      <SpeedLines />
      <div>
        <p className="display text-outline text-[10rem] leading-none sm:text-[16rem]">404</p>
        <h1 className="display -mt-6 text-5xl sm:text-7xl">{dict.notFound.title}</h1>
        <p className="mx-auto mt-4 max-w-md text-white/60">{dict.notFound.text}</p>
        <Link href={`/${lang}`} className="btn-race mt-10">
          {dict.notFound.back}
        </Link>
      </div>
    </section>
  );
}
