import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import { VideoForm } from "@/components/admin/CornerForms";
import { requireAdmin } from "@/lib/auth";
import { videoGet } from "@/lib/corner";

export const metadata: Metadata = { title: "Videoyu düzenle" };

export default async function EditVideoPage({ params }: PageProps<"/admin/videos/[id]">) {
  await requireAdmin();
  const row = await videoGet(Number((await params).id));
  if (!row) notFound();
  return (
    <>
      <BackLink href="/admin/videos">Videolar</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{row.title_tr || row.title_en}</h1>
      <VideoForm initial={row} />
    </>
  );
}
