import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import { SeriesForm } from "@/components/admin/SiteContentForms";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Yeni seri" };

export default async function NewSeriesPage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/series">Seriler</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni seri</h1>
      <SeriesForm
        initial={{ slug: "", sort_order: 100, is_active: true, name_tr: "", name_en: "", short_name: "", color: "#e10600", live_path: "", match_words: "", blurb_tr: "", blurb_en: "" }}
      />
    </>
  );
}
