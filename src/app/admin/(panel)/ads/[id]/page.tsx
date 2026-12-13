import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdForm from "@/components/admin/AdForm";
import { BackLink } from "@/components/admin/ContentList";
import { ads } from "@/lib/ads";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Reklamı düzenle" };

export default async function EditAdPage({ params }: PageProps<"/admin/ads/[id]">) {
  await requireAdmin("admin");
  const ad = await ads.get(Number((await params).id));
  if (!ad) notFound();
  return (
    <>
      <BackLink href="/admin/ads">Reklamlar</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{ad.name}</h1>
      <AdForm initial={ad} />
    </>
  );
}
