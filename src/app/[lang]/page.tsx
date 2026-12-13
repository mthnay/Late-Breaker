import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdSlot } from "@/components/ads";
import { OnThisDayBox } from "@/components/on-this-day";
import {
  AcademySection,
  Hero,
  LatestNews,
  NextEventPanel,
  Pillars,
  ResultsTicker,
  SponsorsSection,
  Stats,
  TeamSection,
  UpcomingEvents,
  WorldNext,
} from "@/components/home";
import OrganizationJsonLd from "@/components/OrganizationJsonLd";
import { CtaBanner } from "@/components/race";
import { PitLane, SkidDivider } from "@/components/scenes";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { alternates: alternatesFor(lang, "") };
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const p = { lang, dict };

  // The static hero renders instantly; database-backed sections stream in.
  // Static sections sit in their own <Suspense> too: React then hydrates them one by one,
  // in short tasks, instead of in one long task that blocks the page (Total Blocking Time).
  return (
    <>
      <Hero {...p}>
        <Suspense fallback={null}>
          <NextEventPanel {...p} />
        </Suspense>
      </Hero>
      <Suspense fallback={null}>
        <ResultsTicker {...p} />
      </Suspense>
      <Suspense fallback={null}>
        <Pillars {...p} />
      </Suspense>
      <Suspense fallback={null}>
        <PitLane {...p} />
      </Suspense>
      <Suspense fallback={null}>
        <Stats dict={dict} />
      </Suspense>
      <Suspense fallback={null}>
        <SkidDivider />
      </Suspense>
      <Suspense fallback={null}>
        <UpcomingEvents {...p} />
      </Suspense>
      <Suspense fallback={null}>
        <WorldNext {...p} />
      </Suspense>
      <div className="container-page py-10">
        <Suspense fallback={null}>
          <OnThisDayBox lang={lang} dict={dict} limit={4} />
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <TeamSection {...p} />
      </Suspense>
      <Suspense fallback={null}>
        <AcademySection {...p} />
      </Suspense>
      <Suspense fallback={null}>
        <SkidDivider reverse />
      </Suspense>
      <Suspense fallback={null}>
        <LatestNews {...p} />
      </Suspense>
      <AdSlot placement="home" lang={lang} dict={dict} className="container-page py-10" />
      <Suspense fallback={null}>
        <SponsorsSection {...p} />
      </Suspense>
      <Suspense fallback={null}>
        <CtaBanner {...p} />
      </Suspense>
      <Suspense fallback={null}>
        <OrganizationJsonLd description={dict.meta.description} />
      </Suspense>
    </>
  );
}
