import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import { getLegalDoc } from "@/lib/legal";
import { load } from "@/lib/load";
import { getSettings } from "@/lib/settings";
import { site } from "@/lib/site";
import { PageHero } from "./race";

async function LegalBody({ kind, lang }: { kind: "privacy" | "cookies"; lang: Locale }) {
  const settings = await getSettings();
  const doc = await load("legal", () => getLegalDoc(kind, lang, settings, site.name), null);
  if (!doc) return null;
  return (
    <div className="max-w-3xl space-y-8 leading-7 text-white/70">
      <p className="text-lg">{doc.intro}</p>
      {doc.sections.map((s, i) => (
        <section key={i}>
          {s.heading && <h2 className="display text-3xl text-white">{s.heading}</h2>}
          {s.paragraphs?.map((p, j) => (
            <p key={j} className="mt-3">
              {p}
            </p>
          ))}
          {s.items && (
            <ul className="mt-3 list-disc space-y-1.5 pl-6 marker:text-brand-500">
              {s.items.map((item, j) => (
                <li key={j}>{item}</li>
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
      <PageHero title={title} />
      <section className="container-page py-14">
        <Suspense fallback={<div className="h-96 max-w-3xl animate-pulse bg-white/[0.04]" />}>
          <LegalBody kind={kind} lang={lang} />
        </Suspense>
      </section>
    </>
  );
}
