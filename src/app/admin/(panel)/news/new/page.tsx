import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import PostEditor, { type PostEditorValues } from "@/components/admin/PostEditor";
import { POST_CATEGORY_OPTIONS } from "@/lib/admin-options";
import { requireAdmin } from "@/lib/auth";
import { draftableEvents, loadDraftEvent, templates } from "@/lib/editorial";
import { draftFromEvent, isReport, type DraftText } from "@/lib/post-drafts";
import { slugify } from "@/lib/riders-format";
import { isPostCategory } from "@/lib/posts";
import { site } from "@/lib/site";
import { toLocalInput } from "@/lib/time";

export const metadata: Metadata = { title: "Yeni haber" };

const category = Object.fromEntries(POST_CATEGORY_OPTIONS);
const day = (d: Date | string) => new Date(d).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long" });

function blank(text?: Partial<DraftText>): PostEditorValues {
  return {
    id: null,
    status: "draft",
    // Follows the title until edited; the server picks a free one if it is taken.
    slug: slugify(text?.title_tr ?? ""),
    category: text?.category && isPostCategory(text.category) ? text.category : "race",
    published_at: toLocalInput(new Date()),
    image_id: null,
    is_featured: false,
    video_url: "",
    title_tr: text?.title_tr ?? "",
    title_en: text?.title_en ?? "",
    excerpt_tr: text?.excerpt_tr ?? "",
    excerpt_en: text?.excerpt_en ?? "",
    body_tr: text?.body_tr ?? "",
    body_en: text?.body_en ?? "",
  };
}

export default async function NewPostPage({ searchParams }: PageProps<"/admin/news/new">) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const templateId = Number(sp.template);
  const eventId = Number(sp.event);

  let start: { values: PostEditorValues; from: string } | null = null;
  if (sp.blank) start = { values: blank(), from: "Boş haber" };
  else if (templateId) {
    const t = await templates.get(templateId);
    if (!t) notFound();
    start = { values: blank(t), from: `Şablon: ${t.name}` };
  } else if (eventId) {
    const e = await loadDraftEvent(eventId);
    if (!e) notFound();
    start = { values: blank(draftFromEvent(e)), from: `${isReport(e) ? "Yarış raporu" : "Ön bakış"}: ${e.title_tr}` };
  }

  if (start)
    return (
      <>
        <BackLink href="/admin/news/new">Başka bir başlangıç seç</BackLink>
        <div className="mt-4 mb-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Yeni haber</h1>
          <span className="text-sm text-slate-500">{start.from}</span>
        </div>
        <PostEditor initial={start.values} role={me.role} siteUrl={site.url} updatedAt={null} />
      </>
    );

  const [list, events] = await Promise.all([templates.list(), draftableEvents()]);
  const past = events.filter((e) => e.past);
  const upcoming = events.filter((e) => !e.past);

  return (
    <>
      <BackLink href="/admin/news">Haberler</BackLink>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Yeni haber</h1>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        Boş bir sayfayla başlayın, hazır bir şablon seçin ya da takvimdeki bir yarıştan otomatik taslak oluşturun. Şablonlardaki{" "}
        <code className="rounded bg-slate-100 px-1">[BÜYÜK HARF]</code> alanları doldurulmadan haber yayına gönderilemez.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section>
          <h2 className="mb-3 font-semibold">Takvimden otomatik taslak</h2>
          <div className="space-y-2">
            {events.length === 0 && <p className="rounded-2xl bg-white p-6 text-sm text-slate-500 ring-1 ring-slate-200">Takvimde etkinlik yok.</p>}
            {past.map((e) => (
              <Starter
                key={e.id}
                href={`/admin/news/new?event=${e.id}`}
                title={e.title}
                tag="Yarış raporu"
                tagTone="brand"
                text={`${day(e.starts_at)} · ${e.venue} · ${e.results ? `${e.results} sonuç satırı: sıralamalar ve takımımızın sonuçları hazır gelir` : "sonuçlar henüz girilmemiş; önce girerseniz sıralamalar da otomatik dolar"}`}
              />
            ))}
            {upcoming.map((e) => (
              <Starter
                key={e.id}
                href={`/admin/news/new?event=${e.id}`}
                title={e.title}
                tag="Ön bakış"
                tagTone="sky"
                text={`${day(e.starts_at)} · ${e.venue} · seans programı, pist bilgisi ve yayın bilgisi hazır gelir`}
              />
            ))}
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="font-semibold">Şablonlar</h2>
            <Link href="/admin/news/templates" className="text-sm text-brand-600 hover:underline">
              Şablonları yönet
            </Link>
          </div>
          <div className="space-y-2">
            <Starter href="/admin/news/new?blank=1" title="Boş haber" tag="Sıfırdan" tagTone="muted" text="Tüm alanlar boş başlar." />
            {list.map((t) => (
              <Starter key={t.id} href={`/admin/news/new?template=${t.id}`} title={t.name} tag={category[t.category]} tagTone="muted" text={t.description} />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

const TONES = {
  brand: "bg-brand-50 text-brand-700 ring-brand-100",
  sky: "bg-sky-50 text-sky-800 ring-sky-200",
  muted: "bg-slate-100 text-slate-600 ring-slate-200",
};

function Starter({ href, title, tag, tagTone, text }: { href: string; title: string; tag: string; tagTone: keyof typeof TONES; text: string }) {
  return (
    <Link href={href} className="group block rounded-2xl bg-white p-4 ring-1 ring-slate-200 transition hover:ring-brand-300 hover:shadow-sm">
      <span className="flex items-start justify-between gap-3">
        <span className="font-medium group-hover:text-brand-700">{title}</span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${TONES[tagTone]}`}>{tag}</span>
      </span>
      {text && <span className="mt-1 block text-sm text-slate-500">{text}</span>}
    </Link>
  );
}
