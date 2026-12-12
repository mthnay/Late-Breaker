import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { SPONSOR_TIER_OPTIONS } from "@/lib/admin-options";
import { requireAdmin } from "@/lib/auth";
import { packages, sponsors } from "@/lib/sponsors";
import Link from "next/link";

export const metadata: Metadata = { title: "Sponsorlar" };

const tier = Object.fromEntries(SPONSOR_TIER_OPTIONS);

export default async function AdminSponsorsPage() {
  await requireAdmin();
  const [rows, pkgs] = await Promise.all([sponsors.list(), packages.list()]);
  return (
    <>
      <ContentHeader
        title="Sponsorlar"
        newHref="/admin/sponsors/new"
        newLabel="Yeni sponsor"
        intro="Logolar ana sayfadaki kayan şeritte ve sponsorluk bölümünde seviyelerine göre sıralanır."
      />
      <ContentList
        entity="sponsors"
        basePath="/admin/sponsors"
        empty="Henüz sponsor yok."
        items={rows.map((s) => ({
          id: s.id,
          title: s.name,
          imageId: s.logo_id,
          active: s.is_active,
          meta: [tier[s.tier], s.url, `sıra ${s.sort_order}`].filter(Boolean).join(" · "),
        }))}
      />

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight">Sponsorluk paketleri</h2>
        <Link href="/admin/sponsors/packages/new" className="btn-primary">
          + Yeni paket
        </Link>
      </div>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        Sitedeki <a href="/tr/partners" target="_blank" className="text-brand-600 hover:underline">Sponsorluk</a> sayfasında gösterilen paketler.
        Erişim rakamları ve medya kiti bağlantısı Ayarlar → Sponsorluk sayfası bölümünden düzenlenir.
      </p>
      <ContentList
        entity="packages"
        basePath="/admin/sponsors/packages"
        empty="Henüz paket yok. Paket eklemezseniz sayfada yalnızca iletişim çağrısı gösterilir."
        items={pkgs.map((p) => ({
          id: p.id,
          title: p.name_tr,
          active: p.is_active,
          badges: p.is_featured ? ["Öne çıkan"] : [],
          meta: [p.price_tr || "Teklif alın", `${p.benefits_tr.split(/\r?\n/).filter((l) => l.trim()).length} madde`, `sıra ${p.sort_order}`].join(" · "),
        }))}
      />
    </>
  );
}
