import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Paragraphs, Position, SpeedLines, flag } from "@/components/race";
import { Breadcrumbs } from "@/components/weekend";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getDriver } from "@/lib/drivers";
import { getDriverResults } from "@/lib/events";
import { iconPath } from "@/lib/icons";
import { mediaUrl } from "@/lib/media";
import { formatDay } from "@/lib/time";
import { load } from "@/lib/load";

export async function generateMetadata({ params }: PageProps<"/[lang]/team/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const driver = await getDriver(lang, slug).catch(() => null);
  if (!driver) return {};
  const name = `${driver.first_name} ${driver.last_name}`;
  const img = mediaUrl(driver.image_id);
  const description = [driver.role, driver.vehicle].filter(Boolean).join(" · ") || undefined;
  return {
    title: name,
    description,
    alternates: alternatesFor(lang, `/team/${slug}`),
    openGraph: { title: name, description, ...(img ? { images: [img] } : {}) },
  };
}

export default async function DriverPage({ params }: PageProps<"/[lang]/team/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, driver] = await Promise.all([getDictionary(lang), load("driver", () => getDriver(lang, slug), null)]);
  if (!driver) notFound();
  const results = await getDriverResults(lang, driver.id);
  const t = dict.team;
  const img = mediaUrl(driver.image_id);

  const finished = results.filter((r) => r.status === "finished");
  const stats: [string, number][] = [
    [dict.stats.races, results.length],
    [dict.stats.wins, finished.filter((r) => r.position === 1).length],
    [dict.stats.podiums, finished.filter((r) => r.position !== null && r.position <= 3).length],
    [dict.results.points, results.reduce((s, r) => s + r.points, 0)],
  ];

  return (
    <>
      <section className="relative isolate overflow-hidden bg-carbon-950 pt-28">
        <div className="carbon absolute inset-0 -z-10" aria-hidden />
        <SpeedLines />
        {driver.number !== null && (
          <span className="display text-outline pointer-events-none absolute -right-8 bottom-0 -z-10 text-[28rem] leading-[0.75] select-none" aria-hidden>
            {driver.number}
          </span>
        )}
        <div className="container-page grid items-end gap-10 lg:grid-cols-[1fr_1fr]">
          <div className="pb-14">
            <Breadcrumbs lang={lang} dict={dict} items={[{ label: dict.nav.team, href: `/${lang}/team` }, { label: `${driver.first_name} ${driver.last_name}` }]} />
            <p className="eyebrow mt-10">
              {dict.disciplines[driver.discipline]} {driver.number !== null && `· #${driver.number}`}
            </p>
            <h1 className="display mt-4 animate-rise text-7xl sm:text-8xl lg:text-9xl">
              <span className="block text-4xl text-white/60 sm:text-5xl">{driver.first_name}</span>
              {driver.last_name}
            </h1>
            {driver.role && <p className="mt-4 text-xl text-white/70">{driver.role}</p>}
            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4 text-sm">
              {driver.vehicle && (
                <div>
                  <dt className="text-xs font-semibold tracking-[0.2em] text-white/40 uppercase">{t.vehicle}</dt>
                  <dd className="mt-1 text-lg font-semibold">{driver.vehicle}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-semibold tracking-[0.2em] text-white/40 uppercase">{t.nationality}</dt>
                <dd className="mt-1 text-lg font-semibold">
                  {flag(driver.nationality)} {driver.nationality}
                </dd>
              </div>
            </dl>
            {driver.instagram && (
              <a href={driver.instagram} target="_blank" rel="noopener noreferrer" className="btn-line mt-8">
                {t.follow}
              </a>
            )}
          </div>
          <div className="relative aspect-[4/5] w-full max-w-md justify-self-center lg:justify-self-end">
            {img ? (
              <Image src={img} alt={`${driver.first_name} ${driver.last_name}`} fill priority sizes="(min-width: 1024px) 40vw, 90vw" className="animate-rise object-cover" />
            ) : (
              <div className="grid size-full place-items-center bg-white/[0.03]">
                <svg viewBox="0 0 24 24" className="size-40 text-white/10" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
                  <path d={iconPath(driver.discipline === "moto" ? "helmet" : "wheel")} />
                </svg>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-carbon-950 to-transparent" />
          </div>
        </div>
      </section>

      {results.length > 0 && (
        <section className="border-y border-white/[0.06] bg-carbon-900">
          <dl className="container-page grid grid-cols-2 gap-px lg:grid-cols-4">
            {stats.map(([label, n]) => (
              <div key={label} className="py-8">
                <dd className="display text-6xl">{n}</dd>
                <dt className="mt-1 text-xs font-semibold tracking-[0.2em] text-white/45 uppercase">{label}</dt>
              </div>
            ))}
          </dl>
          <p className="container-page pb-5 text-xs text-white/35">{t.stats}</p>
        </section>
      )}

      <section className="container-page grid gap-14 py-16 lg:grid-cols-2">
        {driver.bio && (
          <div>
            <h2 className="eyebrow">{t.bio}</h2>
            <Paragraphs text={driver.bio} className="mt-6" />
          </div>
        )}
        <div className={driver.bio ? "" : "lg:col-span-2"}>
          <h2 className="eyebrow">{t.results}</h2>
          {results.length === 0 ? (
            <p className="mt-6 text-white/50">{t.noResults}</p>
          ) : (
            <ul className="mt-6 divide-y divide-white/[0.07] border-y border-white/[0.07]">
              {results.map((r, i) => (
                <li key={`${r.slug}-${r.class}-${i}`}>
                  <Link href={`/${lang}/calendar/${r.slug}`} className="group flex items-center gap-5 py-4 transition hover:bg-white/[0.03] sm:px-3">
                    <span className="w-12 shrink-0 text-center">
                      <Position result={r} dict={dict} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold group-hover:text-brand-400">{r.title}</span>
                      <span className="block text-xs text-white/45">
                        {formatDay(r.starts_at, lang)}
                        {r.class && ` · ${r.class}`}
                      </span>
                    </span>
                    {r.points > 0 && <span className="font-display text-lg font-bold tabular-nums">{r.points}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
