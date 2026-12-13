import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import { BulletinForm } from "@/components/admin/SiteContentForms";
import { requireAdmin } from "@/lib/auth";
import { bulletinsRepo } from "@/lib/bulletins";
import { toLocalInput } from "@/lib/time";

export const metadata: Metadata = { title: "Sayıyı düzenle" };

export default async function EditBulletinPage({ params }: PageProps<"/admin/bulletins/[id]">) {
  const admin = await requireAdmin();
  const row = await bulletinsRepo.get(Number((await params).id));
  if (!row) notFound();
  return (
    <>
      <BackLink href="/admin/bulletins">Üye bülteni</BackLink>
      <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{row.title_tr || row.title_en}</h1>
        {admin.role === "admin" && (
          <Link href={`/admin/campaigns/new?bulletin=${row.id}`} className="rounded-lg px-4 py-2 text-sm font-medium ring-1 ring-slate-300 hover:bg-slate-50">
            ✉ Üyelere e-postayla duyur
          </Link>
        )}
      </div>
      <BulletinForm initial={{ ...row, published_at: toLocalInput(row.published_at) }} />
    </>
  );
}
