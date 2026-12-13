import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { bulletinsRepo } from "@/lib/bulletins";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Üye bülteni" };

export default async function AdminBulletinsPage() {
  await requireAdmin();
  const rows = await bulletinsRepo.list();
  return (
    <>
      <ContentHeader
        title="Üye bülteni"
        newHref="/admin/bulletins/new"
        newLabel="Yeni sayı"
        intro="Sadece giriş yapmış üyelerin okuyabildiği yazılar (sitede Hesabım › Üye bülteni). İleri tarihli bir sayı o an gelince açılır."
      />
      <ContentList
        entity="bulletins"
        basePath="/admin/bulletins"
        empty="Henüz sayı yok."
        items={rows.map((b) => ({
          id: b.id,
          title: b.title_tr || b.title_en,
          active: b.is_active,
          meta: [formatDate(b.published_at), b.published_at > new Date() ? "planlandı" : null, b.title_en ? "TR + EN" : "sadece TR"].filter(Boolean).join(" · "),
        }))}
      />
    </>
  );
}
