import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import PostForm from "@/components/admin/PostForm";
import { requireAdmin } from "@/lib/auth";
import { toLocalInput } from "@/lib/time";

export const metadata: Metadata = { title: "Yeni haber" };

export default async function NewPostPage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/news">Haberler</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni haber</h1>
      <PostForm
        initial={{
          slug: "",
          category: "race",
          published_at: toLocalInput(new Date()),
          image_id: null,
          is_active: true,
          is_featured: false,
          video_url: "",
          title_tr: "",
          title_en: "",
          excerpt_tr: "",
          excerpt_en: "",
          body_tr: "",
          body_en: "",
        }}
      />
    </>
  );
}
