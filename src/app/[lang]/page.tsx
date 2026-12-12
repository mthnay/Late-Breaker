import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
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
      <Pillars {...p} />
      <PitLane {...p} />
      <Suspense fallback={null}>
        <Stats dict={dict} />
      </Suspense>
      <SkidDivider />
      <Suspense fallback={null}>
        <UpcomingEvents {...p} />
      </Suspense>
      <Suspense fallback={null}>
        <WorldNext {...p} />
      </Suspense>
      <Suspense fallback={null}>
        <TeamSection {...p} />
      </Suspense>
      <Suspense fallback={null}>
        <AcademySection {...p} />
      </Suspense>
      <SkidDivider reverse />
      <Suspense fallback={null}>
        <LatestNews {...p} />
      </Suspense>
      <Suspense fallback={null}>
        <SponsorsSection {...p} />
      </Suspense>
      <CtaBanner {...p} />
      <Suspense fallback={null}>
        <OrganizationJsonLd description={dict.meta.description} />
      </Suspense>
    </>
  );
}
