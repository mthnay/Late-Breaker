import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import PostForm from "@/components/admin/PostForm";
import { requireAdmin } from "@/lib/auth";
import { posts } from "@/lib/posts";
import { toLocalInput } from "@/lib/time";

export const metadata: Metadata = { title: "Haberi düzenle" };

export default async function EditPostPage({ params }: PageProps<"/admin/news/[id]">) {
  await requireAdmin();
  const post = await posts.get(Number((await params).id));
  if (!post) notFound();
  return (
    <>
      <BackLink href="/admin/news">Haberler</BackLink>
      <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{post.title_tr}</h1>
        {post.is_active && (
          <a href={`/tr/news/${post.slug}`} target="_blank" className="text-sm text-brand-600 hover:underline">
            Sitede gör ↗
          </a>
        )}
      </div>
      <PostForm initial={{ ...post, published_at: toLocalInput(post.published_at) }} />
    </>
  );
}
