import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import PageHeader from "@/components/PageHeader";
import CtaBanner from "@/components/CtaBanner";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.about.title, description: dict.about.lead, alternates: alternatesFor(lang, "/about") };
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      <PageHeader title={dict.about.title} subtitle={dict.about.lead} />
      <section className="container-page grid gap-12 py-16 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-5 text-lg leading-8 text-slate-700">
          {dict.about.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <aside className="rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-200">
          <h2 className="font-semibold">{dict.about.valuesTitle}</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {dict.about.values.map((v) => (
              <li key={v} className="rounded-full bg-white px-3 py-1.5 text-sm ring-1 ring-slate-200">
                {v}
              </li>
            ))}
          </ul>
        </aside>
      </section>
      <CtaBanner lang={lang} cta={dict.cta} />
    </>
  );
}
