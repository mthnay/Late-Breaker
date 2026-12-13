import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import F1NoteForm from "@/components/admin/F1NoteForm";
import { requireAdmin } from "@/lib/auth";
import { F1_DRIVER_ID_RE, getF1NoteFresh } from "@/lib/f1-notes";
import { cachedF1Grid } from "@/lib/live/f1-drivers";

export const metadata: Metadata = { title: "F1 pilotunu düzenle" };

export default async function EditF1DriverPage({ params }: PageProps<"/admin/f1-drivers/[driverId]">) {
  await requireAdmin();
  const { driverId } = await params;
  if (!F1_DRIVER_ID_RE.test(driverId)) notFound();
  const [grid, row] = await Promise.all([cachedF1Grid().catch(() => null), getF1NoteFresh(driverId)]);
  const d = grid?.drivers.find((x) => x.id === driverId);
  if (!d && !row) notFound();
  const name = d?.name ?? driverId;
  const summary = d ? [d.name, d.teamName, d.number !== null ? `#${d.number}` : "", d.nationality].filter(Boolean).join(" · ") : driverId;
  return (
    <>
      <BackLink href="/admin/f1-drivers">F1 pilotları</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{name}</h1>
      <F1NoteForm
        summary={summary}
        initial={{
          driver_id: driverId,
          photo_id: row?.photo_id ?? null,
          photo_credit: row?.photo_credit ?? "",
          bio_tr: row?.bio_tr ?? "",
          bio_en: row?.bio_en ?? "",
          highlight_tr: row?.highlight_tr ?? "",
          highlight_en: row?.highlight_en ?? "",
          news_title_tr: row?.news_title_tr ?? "",
          news_title_en: row?.news_title_en ?? "",
          news_url: row?.news_url ?? "",
          press_title_tr: row?.press_title_tr ?? "",
          press_title_en: row?.press_title_en ?? "",
          press_url: row?.press_url ?? "",
          press_date: row?.press_date ?? null,
          video_url: row?.video_url ?? "",
          junior_series: row?.junior_series ?? "",
        }}
      />
    </>
  );
}
