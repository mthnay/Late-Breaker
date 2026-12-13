import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import { VideoForm } from "@/components/admin/CornerForms";
import { todayIstanbul } from "@/lib/ads";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Yeni video" };

export default async function NewVideoPage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/videos">Videolar</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni video</h1>
      <VideoForm initial={{ url: "", title_tr: "", title_en: "", published_on: todayIstanbul(), is_active: true }} />
    </>
  );
}
