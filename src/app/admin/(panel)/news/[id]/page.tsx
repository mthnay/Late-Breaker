import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  addPostNoteAction,
  deletePostAction,
  duplicatePostAction,
  restoreRevisionAction,
  reviewPostAction,
  templateFromPostAction,
} from "@/app/admin/news-actions";
import { BackLink } from "@/components/admin/ContentList";
import ConfirmButton from "@/components/admin/ConfirmButton";
import PostEditor from "@/components/admin/PostEditor";
import { StatusBadge, ago, displayStatus } from "@/components/admin/news-ui";
import { requireAdmin } from "@/lib/auth";
import { getEditorialPost, listNotes, listRevisions, type NoteKind } from "@/lib/editorial";
import { formatDate } from "@/lib/format";
import { site } from "@/lib/site";
import { toLocalInput } from "@/lib/time";

export const metadata: Metadata = { title: "Haberi düzenle" };

const SAVED: Record<string, string> = {
  save: "Kaydedildi.",
  submit: "Onaya gönderildi. Yöneticiler haberi inceleyip yayınlayacak.",
  publish: "Yayınlandı.",
  withdraw: "Taslağa alındı.",
  approve: "Onaylandı ve yayınlandı.",
  reject: "Düzeltme istendi; haber taslağa döndü.",
  unpublish: "Yayından kaldırıldı.",
  restored: "Eski sürüm geri yüklendi. Mevcut metin de geçmişe kaydedildi.",
};
const ERRORS: Record<string, string> = {
  checks: "Haber yayın öncesi kontrollerden geçmiyor; önce kırmızı işaretli sorunları düzeltin.",
  locked: "Yayındaki bir haberi yalnızca yönetici değiştirebilir.",
};

const KIND: Record<NoteKind, { text: string; icon: string; tone: string }> = {
  note: { text: "not yazdı", icon: "💬", tone: "bg-slate-100" },
  created: { text: "haberi oluşturdu", icon: "✳️", tone: "bg-slate-100" },
  submitted: { text: "onaya gönderdi", icon: "📨", tone: "bg-amber-100" },
  approved: { text: "onaylayıp yayınladı", icon: "✅", tone: "bg-emerald-100" },
  rejected: { text: "düzeltme istedi", icon: "↩️", tone: "bg-red-100" },
  published: { text: "yayınladı", icon: "🚀", tone: "bg-emerald-100" },
  unpublished: { text: "yayından kaldırdı", icon: "⏸️", tone: "bg-slate-200" },
  restored: { text: "eski sürümü geri yükledi", icon: "⏪", tone: "bg-sky-100" },
};

export default async function EditPostPage({ params, searchParams }: PageProps<"/admin/news/[id]">) {
  const me = await requireAdmin();
  const id = Number((await params).id);
  const post = Number.isInteger(id) ? await getEditorialPost(id) : null;
  if (!post) notFound();
  const sp = await searchParams;
  const [notes, revisions] = await Promise.all([listNotes(id), listRevisions(id)]);
  const isAdmin = me.role === "admin";
  const locked = !isAdmin && post.status === "published";
  const live = displayStatus(post.status, post.published_at) === "published";
  const saved = typeof sp.saved === "string" ? SAVED[sp.saved] : undefined;
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : undefined;

  return (
    <>
      <BackLink href="/admin/news">Haberler</BackLink>
      <div className="mt-4 mb-2 flex flex-wrap items-center gap-3">
        <h1 className="min-w-0 flex-1 text-2xl font-semibold tracking-tight">{post.title_tr || "(başlıksız)"}</h1>
        <StatusBadge status={post.status} publishedAt={post.published_at} />
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
        <span>
          Oluşturan {post.created_by || "—"} · son değişiklik {post.updated_by || "—"}, {ago(post.updated_at)}
        </span>
        <a href={`/tr/preview/news/${post.id}`} target="_blank" className="text-brand-600 hover:underline">
          Önizle (TR) ↗
        </a>
        <a href={`/en/preview/news/${post.id}`} target="_blank" className="text-brand-600 hover:underline">
          Önizle (EN) ↗
        </a>
        {live && (
          <a href={`/tr/news/${post.slug}`} target="_blank" className="text-brand-600 hover:underline">
            Sitede gör ↗
          </a>
        )}
      </div>

      {saved && (
        <p role="status" className="mb-6 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800 ring-1 ring-emerald-200">
          {saved}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-6 rounded-2xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
          {error}
        </p>
      )}

      {isAdmin && post.status === "review" && (
        <section className="mb-6 rounded-2xl bg-amber-50 p-5 ring-1 ring-amber-200">
          <h2 className="font-semibold text-amber-900">Bu haber onay bekliyor</h2>
          <p className="mt-1 text-sm text-amber-900/80">
            {post.updated_by || post.created_by} tarafından {post.submitted_at ? ago(post.submitted_at) : ""} gönderildi. Metni düzeltip aşağıdan
            “Onayla ve yayınla” diyebilir ya da notla geri gönderebilirsiniz.
          </p>
          <form action={reviewPostAction} className="mt-4 flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={post.id} />
            <label className="min-w-64 flex-1 text-sm font-medium text-amber-950">
              Editöre not
              <input name="note" placeholder="ör. Özet fazla uzun, ikinci paragrafı kısaltalım" className="field bg-white" />
            </label>
            <button type="submit" name="decision" value="approve" className="btn-primary">
              Olduğu gibi onayla
            </button>
            <button type="submit" name="decision" value="reject" className="btn border border-amber-300 bg-white text-amber-900 hover:bg-amber-100">
              Düzeltme iste
            </button>
          </form>
        </section>
      )}

      <PostEditor
        key={post.updated_at.toString()}
        initial={{
          id: post.id,
          status: post.status,
          slug: post.slug,
          category: post.category,
          published_at: toLocalInput(post.published_at),
          image_id: post.image_id,
          is_featured: post.is_featured,
          video_url: post.video_url,
          title_tr: post.title_tr,
          title_en: post.title_en,
          excerpt_tr: post.excerpt_tr,
          excerpt_en: post.excerpt_en,
          body_tr: post.body_tr,
          body_en: post.body_en,
        }}
        role={me.role}
        siteUrl={site.url}
        updatedAt={new Date(post.updated_at).toISOString()}
      />

      <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <h2 className="font-semibold">Notlar ve geçmiş</h2>
          <form action={addPostNoteAction} className="mt-4 flex gap-2">
            <input type="hidden" name="id" value={post.id} />
            <input name="body" required maxLength={2000} placeholder="Ekibe not yazın…" aria-label="Not" className="field mt-0" />
            <button type="submit" className="btn-ghost shrink-0">
              Ekle
            </button>
          </form>
          <ol className="mt-5 space-y-4">
            {notes.length === 0 && <li className="text-sm text-slate-500">Henüz kayıt yok.</li>}
            {notes.map((n) => {
              const k = KIND[n.kind] ?? KIND.note;
              return (
                <li key={n.id} className="flex gap-3">
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm ${k.tone}`} aria-hidden>
                    {k.icon}
                  </span>
                  <div className="min-w-0 text-sm">
                    <p>
                      <b>{n.author || "—"}</b> {k.text} <span className="text-slate-400" title={formatDate(n.created_at)}>· {ago(n.created_at)}</span>
                    </p>
                    {n.body && <p className="mt-1 whitespace-pre-line rounded-xl bg-slate-50 px-3 py-2 text-slate-700">{n.body}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
            <h2 className="font-semibold">Eski sürümler</h2>
            <p className="mt-1 text-sm text-slate-500">Her kayıtta önceki metin saklanır (son 30).</p>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {revisions.length === 0 && <li className="py-2 text-slate-500">Henüz eski sürüm yok.</li>}
              {revisions.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate" title={r.title}>
                      {r.title || "(başlıksız)"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {r.author || "—"} · {formatDate(r.created_at)} · {r.words} kelime
                    </p>
                  </div>
                  {!locked && (
                    <form action={restoreRevisionAction}>
                      <input type="hidden" name="id" value={post.id} />
                      <input type="hidden" name="revision" value={r.id} />
                      <ConfirmButton message="Bu sürüm geri yüklensin mi? Şu anki metin de geçmişe kaydedilir." className="btn-ghost px-2.5 py-1 text-xs">
                        Geri yükle
                      </ConfirmButton>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
            <h2 className="font-semibold">Araçlar</h2>
            <div className="mt-3 grid gap-2">
              {isAdmin && post.status === "published" && (
                <form action={reviewPostAction}>
                  <input type="hidden" name="id" value={post.id} />
                  <input type="hidden" name="decision" value="unpublish" />
                  <ConfirmButton message="Haber yayından kaldırılıp taslağa alınsın mı?" className="btn-ghost w-full justify-center">
                    Yayından kaldır
                  </ConfirmButton>
                </form>
              )}
              <form action={duplicatePostAction}>
                <input type="hidden" name="id" value={post.id} />
                <button type="submit" className="btn-ghost w-full justify-center">
                  Taslak kopyasını oluştur
                </button>
              </form>
              <form action={templateFromPostAction}>
                <input type="hidden" name="id" value={post.id} />
                <button type="submit" className="btn-ghost w-full justify-center">
                  Şablon olarak kaydet
                </button>
              </form>
              {!locked && (
                <form action={deletePostAction}>
                  <input type="hidden" name="id" value={post.id} />
                  <ConfirmButton
                    message={`"${post.title_tr}" silinsin mi? Notları ve eski sürümleri de silinir; geri alınamaz.`}
                    className="btn w-full justify-center border border-red-200 text-red-600 hover:bg-red-50"
                  >
                    Haberi sil
                  </ConfirmButton>
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
