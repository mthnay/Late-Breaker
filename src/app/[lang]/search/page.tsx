import { plainText } from "@/lib/post-format";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyState, PageHero } from "@/components/race";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getAthletes } from "@/lib/athletes";
import { getDrivers } from "@/lib/drivers";
import { getEvents } from "@/lib/events";
import { load } from "@/lib/load";
import { getPosts } from "@/lib/posts";
import { getActiveServices } from "@/lib/services";
import { formatDay } from "@/lib/time";

export async function generateMetadata({ params }: PageProps<"/[lang]/search">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  // Result pages are endless variations of the same content: keep them out of search engines.
  return { title: dict.search.title, robots: { index: false, follow: true } };
}

export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero eyebrow={dict.search.open} title={dict.search.title} subtitle={dict.search.subtitle}>
        <Suspense fallback={<SearchForm lang={lang} dict={dict} q="" />}>
          <SearchBox lang={lang} dict={dict} searchParams={searchParams} />
        </Suspense>
      </PageHero>
      <section className="container-page py-16">
        <Suspense fallback={<div className="h-64 animate-pulse bg-white/[0.04]" aria-hidden />}>
          <Results lang={lang} dict={dict} searchParams={searchParams} />
        </Suspense>
      </section>
    </>
  );
}

type SP = Promise<Record<string, string | string[] | undefined>>;
const readQ = async (sp: SP) => {
  const q = (await sp).q;
  return (typeof q === "string" ? q : "").trim().slice(0, 80);
};

async function SearchBox({ lang, dict, searchParams }: { lang: Locale; dict: Dictionary; searchParams: SP }) {
  return <SearchForm lang={lang} dict={dict} q={await readQ(searchParams)} />;
}

function SearchForm({ lang, dict, q }: { lang: Locale; dict: Dictionary; q: string }) {
  return (
    <Form action={`/${lang}/search`} className="flex max-w-3xl gap-0" role="search">
      <label htmlFor="q" className="sr-only">
        {dict.search.title}
      </label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={q}
        placeholder={dict.search.placeholder}
        autoComplete="off"
        minLength={2}
        maxLength={80}
        className="min-w-0 flex-1 bg-white/[0.06] px-5 py-4 text-lg text-white ring-1 ring-white/15 outline-none placeholder:text-white/35 focus:ring-brand-500"
      />
      <button type="submit" className="btn-race shrink-0 px-7">
        {dict.search.button}
      </button>
    </Form>
  );
}

/** Lower-case, accent- and dotless-i-insensitive form for matching ("İstanbul" ≈ "istanbul" ≈ "ıstanbul"). */
const norm = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

type Hit = { href: string; title: string; meta: string; text: string; score: number };
type Group = { key: keyof Dictionary["search"]["groups"]; hits: Hit[] };

function rank(terms: string[], title: string, ...rest: string[]) {
  const t = norm(title);
  const body = norm(rest.join(" "));
  let score = 0;
  for (const term of terms) {
    if (t.includes(term)) score += t.startsWith(term) ? 4 : 3;
    else if (body.includes(term)) score += 1;
    else return 0; // every word must appear somewhere
  }
  return score;
}

/** A short excerpt around the first matching word. */
function snippet(text: string, terms: string[]) {
  const flat = text.replace(/\s+/g, " ").trim();
  const n = norm(flat);
  const at = Math.min(...terms.map((t) => n.indexOf(t)).filter((i) => i >= 0), Infinity);
  if (!Number.isFinite(at) || at < 60) return flat.slice(0, 160) + (flat.length > 160 ? "…" : "");
  return "…" + flat.slice(at - 50, at + 110) + (flat.length > at + 110 ? "…" : "");
}

async function Results({ lang, dict, searchParams }: { lang: Locale; dict: Dictionary; searchParams: SP }) {
  const q = await readQ(searchParams);
  const t = dict.search;
  if (q.length < 2) return <p className="text-white/50">{t.hint}</p>;
  const terms = norm(q).split(/\s+/).filter(Boolean);

  const [events, posts, drivers, athletes, programs] = await Promise.all([
    load("search:events", () => getEvents(lang).then((r) => r.all), []),
    load("search:posts", () => getPosts(lang), []),
    load("search:drivers", () => getDrivers(lang), []),
    load("search:athletes", () => getAthletes(lang), []),
    load("search:programs", () => getActiveServices(lang), []),
  ]);

  const sort = (hits: Hit[]) => hits.filter((h) => h.score > 0).sort((a, b) => b.score - a.score).slice(0, 20);
  const groups: Group[] = [
    {
      key: "events",
      hits: sort(
        events.map((e) => ({
          href: `/${lang}/calendar/${e.slug}`,
          title: e.title,
          meta: [formatDay(e.starts_at, lang), dict.kinds[e.kind], e.venue].filter(Boolean).join(" · "),
          text: snippet(e.summary || e.body, terms),
          score: rank(terms, e.title, e.venue, e.city, e.summary, e.body, dict.kinds[e.kind], dict.disciplines[e.discipline], String(e.season)),
        })),
      ),
    },
    {
      key: "news",
      hits: sort(
        posts.map((p) => ({
          href: `/${lang}/news/${p.slug}`,
          title: p.title,
          meta: `${formatDay(p.published_at, lang)} · ${dict.categories[p.category]}`,
          text: snippet(p.excerpt || plainText(p.body), terms),
          score: rank(terms, p.title, p.excerpt, p.body, dict.categories[p.category]),
        })),
      ),
    },
    {
      key: "team",
      hits: sort(
        drivers.map((d) => ({
          href: `/${lang}/team/${d.slug}`,
          title: `${d.number !== null ? `#${d.number} ` : ""}${d.first_name} ${d.last_name}`,
          meta: [d.role, dict.disciplines[d.discipline], d.vehicle].filter(Boolean).join(" · "),
          text: snippet(d.bio, terms),
          score: rank(terms, `${d.first_name} ${d.last_name}`, d.role, d.vehicle, d.bio, dict.disciplines[d.discipline]),
        })),
      ),
    },
    {
      key: "athletes",
      hits: sort(
        athletes.map((a) => ({
          href: `/${lang}/athletes#${a.slug}`,
          title: a.name,
          meta: [a.series, a.team_name].filter(Boolean).join(" · "),
          text: snippet(a.note, terms),
          score: rank(terms, a.name, a.series, a.team_name, a.note),
        })),
      ),
    },
    {
      key: "academy",
      hits: sort(
        programs.map((p) => ({
          href: `/${lang}/academy#${p.slug}`,
          title: p.title,
          meta: p.price,
          text: snippet(p.summary, terms),
          score: rank(terms, p.title, p.summary, p.features.join(" ")),
        })),
      ),
    },
  ].filter((g): g is Group => g.hits.length > 0) as Group[];

  const total = groups.reduce((n, g) => n + g.hits.length, 0);
  if (total === 0) return <EmptyState>{t.none}</EmptyState>;

  return (
    <>
      <p className="font-display text-lg font-bold tracking-[0.12em] text-white/60 uppercase italic" role="status">
        “{q}” · {total} {t.results}
      </p>
      <div className="mt-10 grid gap-14 lg:grid-cols-[14rem_1fr]">
        <nav className="hidden lg:block" aria-label={t.title}>
          <ul className="sticky top-[calc(var(--header-offset)+3rem)] space-y-1 transition-[top] duration-500">
            {groups.map((g) => (
              <li key={g.key}>
                <a href={`#r-${g.key}`} className="flex justify-between px-3 py-2 text-sm font-semibold text-white/60 transition hover:bg-white/[0.05] hover:text-white">
                  {t.groups[g.key]} <span className="text-white/35 tabular-nums">{g.hits.length}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-14">
          {groups.map((g) => (
            <section key={g.key} id={`r-${g.key}`} className="scroll-mt-28">
              <h2 className="eyebrow">{t.groups[g.key]}</h2>
              <ul className="mt-4 divide-y divide-white/[0.07] border-y border-white/[0.07]">
                {g.hits.map((h) => (
                  <li key={h.href}>
                    <Link href={h.href} className="group block py-5 transition hover:bg-white/[0.03] sm:px-4">
                      {h.meta && <span className="block text-xs font-semibold tracking-[0.15em] text-white/45 uppercase">{h.meta}</span>}
                      <span className="display mt-1 block text-3xl transition group-hover:text-brand-400">{h.title}</span>
                      {h.text && <span className="mt-2 block max-w-3xl text-sm leading-6 text-white/55">{h.text}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
