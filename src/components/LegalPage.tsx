import { Suspense } from "react";
import { getLegalDoc } from "@/content/legal";
import type { Locale } from "@/i18n/config";
import { getSettings } from "@/lib/settings";
import { site } from "@/lib/site";
import PageHeader from "./PageHeader";

async function LegalBody({ kind, lang }: { kind: "privacy" | "cookies"; lang: Locale }) {
  const doc = getLegalDoc(kind, lang, await getSettings(), site.name);
  return (
    <div className="max-w-3xl space-y-8 leading-7 text-slate-700">
      <p className="text-lg">{doc.intro}</p>
      {doc.sections.map((s) => (
        <section key={s.heading}>
          <h2 className="text-xl font-semibold text-slate-900">{s.heading}</h2>
          {s.paragraphs?.map((p) => (
            <p key={p} className="mt-3">
              {p}
            </p>
          ))}
          {s.items && (
            <ul className="mt-3 list-disc space-y-1.5 pl-6 marker:text-brand-500">
              {s.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

export default function LegalPage({ kind, lang, title }: { kind: "privacy" | "cookies"; lang: Locale; title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <section className="container-page py-14">
        <Suspense fallback={<div className="h-96 max-w-3xl animate-pulse rounded-2xl bg-slate-50" />}>
          <LegalBody kind={kind} lang={lang} />
        </Suspense>
      </section>
    </>
  );
}
