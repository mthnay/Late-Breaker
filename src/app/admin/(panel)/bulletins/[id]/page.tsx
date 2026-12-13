import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import { BulletinForm } from "@/components/admin/SiteContentForms";
import { requireAdmin } from "@/lib/auth";
import { bulletinsRepo } from "@/lib/bulletins";
import { toLocalInput } from "@/lib/time";

export const metadata: Metadata = { title: "Sayıyı düzenle" };

export default async function EditBulletinPage({ params }: PageProps<"/admin/bulletins/[id]">) {
  await requireAdmin();
  const row = await bulletinsRepo.get(Number((await params).id));
  if (!row) notFound();
  return (
    <>
      <BackLink href="/admin/bulletins">Üye bülteni</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{row.title_tr || row.title_en}</h1>
      <BulletinForm initial={{ ...row, published_at: toLocalInput(row.published_at) }} />
    </>
  );
}
