import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import DriverForm from "@/components/admin/DriverForm";
import { requireAdmin } from "@/lib/auth";
import { drivers } from "@/lib/drivers";

export const metadata: Metadata = { title: "Sporcuyu düzenle" };

export default async function EditDriverPage({ params }: PageProps<"/admin/team/[id]">) {
  await requireAdmin();
  const driver = await drivers.get(Number((await params).id));
  if (!driver) notFound();
  return (
    <>
      <BackLink href="/admin/team">Takım</BackLink>
      <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          {driver.first_name} {driver.last_name}
        </h1>
        {driver.is_active && (
          <a href={`/tr/team/${driver.slug}`} target="_blank" className="text-sm text-brand-600 hover:underline">
            Sitede gör ↗
          </a>
        )}
      </div>
      <DriverForm initial={driver} />
    </>
  );
}
