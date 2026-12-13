"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { checked, commitImage, deleteAllMedia, discardImage, takeImage, text } from "@/lib/admin-form";
import { requireAdmin, type Admin } from "@/lib/auth";
import { logFromSession } from "@/lib/activity";
import {
  addNote,
  createPost,
  duplicateTitle,
  freeSlug,
  getEditorialPost,
  getRevision,
  revisionContent,
  setPostStatus,
  slugTaken,
  templates,
  updatePost,
  withTransaction,
  type EditorialPost,
  type PostContent,
  type PostStatus,
  type TemplateInput,
} from "@/lib/editorial";
import { esc, sendMail, smtpConfigured } from "@/lib/mailer";
import { query } from "@/lib/db";
import { blocking, checkPost } from "@/lib/post-format";
import { POSTS_TAG, isPostCategory } from "@/lib/posts";
import { slugify } from "@/lib/riders-format";
import { getSettingsFresh } from "@/lib/settings";
import { site } from "@/lib/site";
import { fromLocalInput, toLocalInput } from "@/lib/time";

export type PostEditorState = {
  errors?: Record<string, string | undefined>;
  values?: Record<string, unknown>;
  /** Set after a save that stayed on the page. */
  saved?: string;
};

/**
 * What each role may do:
 *  - editor: write and save drafts, send them for review, withdraw them; cannot change a published post.
 *  - admin: everything, including publishing directly, approving/rejecting and unpublishing.
 */
type Intent = "save" | "submit" | "publish" | "withdraw";
const INTENTS: Intent[] = ["save", "submit", "publish", "withdraw"];

const canEdit = (me: Admin, post: EditorialPost | null) => me.role === "admin" || !post || post.status !== "published";

function readContent(fd: FormData, existing: EditorialPost | null): { content: PostContent; publishedRaw: string } {
  const publishedRaw = text(fd, "published_at");
  const category = text(fd, "category");
  return {
    publishedRaw,
    content: {
      slug: text(fd, "slug").toLowerCase(),
      category: isPostCategory(category) ? category : "general",
      published_at: fromLocalInput(publishedRaw) ?? new Date(),
      image_id: existing?.image_id ?? null,
      is_featured: checked(fd, "is_featured"),
      video_url: text(fd, "video_url"),
      title_tr: text(fd, "title_tr"),
      title_en: text(fd, "title_en"),
      excerpt_tr: text(fd, "excerpt_tr"),
      excerpt_en: text(fd, "excerpt_en"),
      // Keep the writer's line breaks; trim only the ends.
      body_tr: String(fd.get("body_tr") ?? "").replace(/\r\n/g, "\n").trim(),
      body_en: String(fd.get("body_en") ?? "").replace(/\r\n/g, "\n").trim(),
    },
  };
}

async function notifyReview(post: { id: number; title: string }, by: string, note: string) {
  if (!smtpConfigured()) return;
  const to = (await getSettingsFresh()).notify_email;
  if (!to) return;
  const url = `${site.url.replace(/\/$/, "")}/admin/news/${post.id}`;
  await sendMail({
    to,
    subject: `Onay bekleyen haber: ${post.title}`,
    text: `${by} bir haberi onaya gönderdi.\n\n${post.title}\n${note ? `\nNot: ${note}\n` : ""}\nİncelemek için: ${url}`,
    html: `<p><b>${esc(by)}</b> bir haberi onaya gönderdi.</p><p style="font-size:18px"><b>${esc(post.title)}</b></p>${note ? `<p>Not: ${esc(note)}</p>` : ""}<p><a href="${esc(url)}">Haberi incele</a></p>`,
  }).catch((err) => console.error("[news] review mail failed", err));
}

export async function savePostAction(_prev: PostEditorState, fd: FormData): Promise<PostEditorState> {
  const me = await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const existing = id ? await getEditorialPost(id) : null;
  if (id && !existing) return { errors: { form: "Haber bulunamadı." } };
  if (!canEdit(me, existing)) return { errors: { form: "Yayındaki bir haberi yalnızca yönetici değiştirebilir. Değişiklik önerinizi not olarak yazın." } };

  const intent = (INTENTS as string[]).includes(String(fd.get("intent"))) ? (fd.get("intent") as Intent) : "save";
  if (intent === "publish" && me.role !== "admin") return { errors: { form: "Yayınlama yetkisi yalnızca yöneticidedir; haberi onaya gönderin." } };

  const { content, publishedRaw } = readContent(fd, existing);
  if (!content.slug && content.title_tr) content.slug = await freeSlug(slugify(content.title_tr), id);
  // An unpublished post whose address is already used gets "-2", "-3"… instead of an error (nothing links to it yet).
  else if (existing?.status !== "published" && content.slug && (await slugTaken(content.slug, id))) content.slug = await freeSlug(content.slug, id);
  const values = { ...content, id, published_at: publishedRaw || toLocalInput(content.published_at), status: existing?.status ?? "draft" };

  // Saving a draft needs only a title and a usable address; the full checks run before review/publishing.
  const errors: Record<string, string> = {};
  if (content.title_tr.length < 2) errors.title_tr = "En azından Türkçe başlığı yazın.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(content.slug) || content.slug.length > 80) errors.slug = "Sadece küçük harf, rakam ve tire kullanın.";
  else if (await slugTaken(content.slug, id)) errors.slug = "Bu kısa ad başka bir haberde kullanılıyor.";
  for (const [k, max] of [["title_tr", 140], ["title_en", 140], ["excerpt_tr", 400], ["excerpt_en", 400], ["body_tr", 20000], ["body_en", 20000], ["video_url", 500]] as const)
    if (content[k].length > max) errors[k] = `En fazla ${max} karakter.`;
  if (publishedRaw && !fromLocalInput(publishedRaw)) errors.published_at = "Geçerli bir tarih ve saat seçin.";
  if (Object.keys(errors).length) return { errors, values };

  const image = await takeImage(fd, "image", content.image_id);
  if ("error" in image) return { errors: { image: image.error }, values };
  const previousImage = content.image_id;
  content.image_id = image.id;

  // Where the post ends up.
  let status: PostStatus = existing?.status ?? "draft";
  if (intent === "submit") status = me.role === "admin" && existing?.status === "published" ? "published" : "review";
  if (intent === "publish") status = "published";
  if (intent === "withdraw") status = "draft";

  if (intent === "submit" || intent === "publish" || (status === "published" && intent === "save")) {
    const issues = blocking(checkPost({ ...content, published_at: content.published_at.toISOString() }));
    if (issues.length) {
      await discardImage(previousImage, content.image_id);
      return {
        errors: { form: `${intent === "submit" ? "Onaya göndermeden" : "Yayınlamadan"} önce ${issues.length} sorunu düzeltin: ${issues.map((i) => i.text).join(" ")}` },
        values: { ...values, image_id: previousImage },
      };
    }
  }

  const note = text(fd, "note").slice(0, 2000);
  let postId = id;
  try {
    postId = await withTransaction(async (q) => {
      if (existing) {
        await updatePost(existing, content, status, me.username, q);
        if (status !== existing.status) {
          const kind = status === "review" ? "submitted" : status === "published" ? "published" : existing.status === "published" ? "unpublished" : "note";
          if (kind !== "note" || note) await addNote(existing.id, me.username, kind, note, q);
        } else if (note) await addNote(existing.id, me.username, "note", note, q);
        return existing.id;
      }
      const newId = await createPost(content, status, me.username, q);
      await addNote(newId, me.username, "created", "", q);
      if (status === "review") await addNote(newId, me.username, "submitted", note, q);
      else if (status === "published") await addNote(newId, me.username, "published", note, q);
      else if (note) await addNote(newId, me.username, "note", note, q);
      return newId;
    });
  } catch (err) {
    await discardImage(previousImage, content.image_id);
    console.error("[news] save failed", err);
    return { errors: { form: "Kaydedilemedi. Lütfen tekrar deneyin." }, values };
  }
  await commitImage(previousImage, content.image_id);
  if (status === "review" && existing?.status !== "review") await notifyReview({ id: postId!, title: content.title_tr }, me.username, note);
  updateTag(POSTS_TAG);
  redirect(`/admin/news/${postId}?saved=${intent}`);
}

/** Approve (publish) or send back with a note. Admins only. */
export async function reviewPostAction(fd: FormData) {
  const me = await requireAdmin("admin");
  const id = Number(fd.get("id"));
  const post = await getEditorialPost(id);
  if (!post) redirect("/admin/news");
  const decision = String(fd.get("decision"));
  const note = text(fd, "note").slice(0, 2000);
  if (decision === "approve") {
    const issues = blocking(checkPost({ ...post, published_at: new Date(post.published_at).toISOString() }));
    if (issues.length) redirect(`/admin/news/${id}?error=checks`);
    await withTransaction(async (q) => {
      await setPostStatus(id, "published", me.username, q);
      await addNote(id, me.username, "approved", note, q);
    });
  } else if (decision === "reject") {
    await withTransaction(async (q) => {
      await setPostStatus(id, "draft", me.username, q);
      await addNote(id, me.username, "rejected", note || "Düzeltme istendi.", q);
    });
  } else if (decision === "unpublish") {
    await withTransaction(async (q) => {
      await setPostStatus(id, "draft", me.username, q);
      await addNote(id, me.username, "unpublished", note, q);
    });
  }
  updateTag(POSTS_TAG);
  const label: Record<string, string> = { approve: "Haberi onaylayıp yayımladı", reject: "Haberi düzeltmeye geri gönderdi", unpublish: "Haberi yayından kaldırdı" };
  if (label[decision]) await logFromSession(label[decision], post.title_tr);
  redirect(`/admin/news/${id}?saved=${decision}`);
}

export async function addPostNoteAction(fd: FormData) {
  const me = await requireAdmin();
  const id = Number(fd.get("id"));
  const body = text(fd, "body");
  if (body && (await getEditorialPost(id))) await addNote(id, me.username, "note", body);
  revalidatePath(`/admin/news/${id}`);
}

/** Puts an earlier version back as the current text (the current one is kept as a revision). */
export async function restoreRevisionAction(fd: FormData) {
  const me = await requireAdmin();
  const id = Number(fd.get("id"));
  const post = await getEditorialPost(id);
  if (!post) redirect("/admin/news");
  if (!canEdit(me, post)) redirect(`/admin/news/${id}?error=locked`);
  const rev = await getRevision(id, Number(fd.get("revision")));
  if (!rev) redirect(`/admin/news/${id}`);
  const content = revisionContent(rev.data, post);
  // The image may have been replaced since; only reuse it if it still exists.
  content.image_id = post.image_id;
  if (await slugTaken(content.slug, id)) content.slug = post.slug;
  const status: PostStatus = post.status === "published" && blocking(checkPost({ ...content, published_at: content.published_at.toISOString() })).length ? "draft" : post.status;
  await withTransaction(async (q) => {
    await updatePost(post, content, status, me.username, q);
    await addNote(id, me.username, "restored", `${new Date(rev.created_at).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })} tarihli sürüm (${rev.author})`, q);
  });
  updateTag(POSTS_TAG);
  redirect(`/admin/news/${id}?saved=restored`);
}

/** Copies a post as a new draft (without the image). */
export async function duplicatePostAction(fd: FormData) {
  const me = await requireAdmin();
  const post = await getEditorialPost(Number(fd.get("id")));
  if (!post) redirect("/admin/news");
  const slug = await freeSlug(`${post.slug}-kopya`);
  const newId = await withTransaction(async (q) => {
    const created = await createPost(
      { ...post, slug, image_id: null, is_featured: false, published_at: new Date(), title_tr: `${post.title_tr} (kopya)`.slice(0, 140) },
      "draft",
      me.username,
      q,
    );
    await addNote(created, me.username, "created", `"${post.title_tr}" haberinden kopyalandı.`, q);
    return created;
  });
  redirect(`/admin/news/${newId}`);
}

export async function deletePostAction(fd: FormData) {
  const me = await requireAdmin();
  const post = await getEditorialPost(Number(fd.get("id")));
  if (!post) redirect("/admin/news");
  if (post.status === "published" && me.role !== "admin") redirect(`/admin/news/${post.id}?error=locked`);
  const { rows } = await query<{ image_id: string | null }>("DELETE FROM posts WHERE id = $1 RETURNING image_id", [post.id]);
  await deleteAllMedia(rows.map((r) => r.image_id).filter((x): x is string => !!x));
  await logFromSession("Haberi sildi", post.title_tr);
  updateTag(POSTS_TAG);
  redirect("/admin/news");
}

/* ---------- Templates ---------- */

export type TemplateFormState = { errors?: Record<string, string | undefined>; values?: Record<string, unknown> };

export async function saveTemplateAction(_prev: TemplateFormState, fd: FormData): Promise<TemplateFormState> {
  const me = await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  if (id && !(await templates.get(id))) return { errors: { form: "Şablon bulunamadı." } };
  const category = text(fd, "category");
  const input: TemplateInput = {
    name: text(fd, "name"),
    description: text(fd, "description"),
    category: isPostCategory(category) ? category : "general",
    title_tr: text(fd, "title_tr"),
    title_en: text(fd, "title_en"),
    excerpt_tr: text(fd, "excerpt_tr"),
    excerpt_en: text(fd, "excerpt_en"),
    body_tr: String(fd.get("body_tr") ?? "").replace(/\r\n/g, "\n").trim(),
    body_en: String(fd.get("body_en") ?? "").replace(/\r\n/g, "\n").trim(),
    sort_order: Number(text(fd, "sort_order")) || 0,
    updated_by: me.username,
  };
  const errors: Record<string, string> = {};
  if (input.name.length < 2 || input.name.length > 80) errors.name = "2–80 karakter bir ad yazın.";
  if (input.description.length > 300) errors.description = "En fazla 300 karakter.";
  if (!input.title_tr && !input.body_tr) errors.body_tr = "Şablonda en azından başlık ya da metin olmalı.";
  for (const k of ["body_tr", "body_en"] as const) if (input[k].length > 20000) errors[k] = "En fazla 20000 karakter.";
  if (Object.keys(errors).length) return { errors, values: { ...input, id } };
  if (id) await templates.update(id, input);
  else await templates.create(input);
  redirect("/admin/news/templates");
}

export async function deleteTemplateAction(fd: FormData) {
  await requireAdmin();
  await templates.remove(Number(fd.get("id")));
  redirect("/admin/news/templates");
}

/** Saves a post's text as a new template. */
export async function templateFromPostAction(fd: FormData) {
  const me = await requireAdmin();
  const post = await getEditorialPost(Number(fd.get("id")));
  if (!post) redirect("/admin/news");
  const newId = await templates.create({
    name: `${post.title_tr}`.slice(0, 80),
    description: "Bir haberden oluşturuldu; değişecek yerleri [BÜYÜK HARF] yer tutucularla işaretleyin.",
    category: post.category,
    title_tr: post.title_tr,
    title_en: post.title_en,
    excerpt_tr: post.excerpt_tr,
    excerpt_en: post.excerpt_en,
    body_tr: post.body_tr,
    body_en: post.body_en,
    sort_order: 100,
    updated_by: me.username,
  });
  redirect(`/admin/news/templates/${newId}`);
}

/** For the editor's live checklist: does another post already use this title? */
export async function checkTitleAction(title_tr: string, title_en: string, id: number | null) {
  await requireAdmin();
  return duplicateTitle(String(title_tr).slice(0, 200), String(title_en).slice(0, 200), id);
}
