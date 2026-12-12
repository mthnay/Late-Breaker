import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ServiceForm from "@/components/admin/ServiceForm";
import { requireAdmin } from "@/lib/auth";
import { getService } from "@/lib/services";

export const metadata: Metadata = { title: "Programı düzenle" };

export default async function EditServicePage({ params }: PageProps<"/admin/services/[id]">) {
  await requireAdmin();
  const id = Number((await params).id);
  const service = Number.isInteger(id) ? await getService(id) : null;
  if (!service) notFound();

  return (
    <>
      <Link href="/admin/services" className="text-sm text-slate-500 hover:text-slate-900">
        ← Programlar
      </Link>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{service.title_tr}</h1>
      <ServiceForm initial={service} />
    </>
  );
}
