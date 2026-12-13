import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import RiderForm from "@/components/admin/RiderForm";
import { requireAdmin } from "@/lib/auth";
import { riders } from "@/lib/riders";

export const metadata: Metadata = { title: "Sporcuyu düzenle" };

export default async function EditRiderPage({ params }: PageProps<"/admin/riders/[id]">) {
  await requireAdmin();
  const row = await riders.get(Number((await params).id));
  if (!row) notFound();
  if (row.motogp_id !== null) redirect(`/admin/riders/motogp/${row.motogp_id}`);
  return (
    <>
      <BackLink href="/admin/riders">Sporcular</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{row.name}</h1>
      <RiderForm initial={row} />
    </>
  );
}
