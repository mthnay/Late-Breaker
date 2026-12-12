import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import PackageForm from "@/components/admin/PackageForm";
import { requireAdmin } from "@/lib/auth";
import { packages } from "@/lib/sponsors";

export const metadata: Metadata = { title: "Paketi düzenle" };

export default async function EditPackagePage({ params }: PageProps<"/admin/sponsors/packages/[id]">) {
  await requireAdmin();
  const pkg = await packages.get(Number((await params).id));
  if (!pkg) notFound();
  return (
    <>
      <BackLink href="/admin/sponsors">Sponsorlar</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{pkg.name_tr}</h1>
      <PackageForm initial={pkg} />
    </>
  );
}
