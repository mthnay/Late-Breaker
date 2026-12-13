import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import EventForm from "@/components/admin/EventForm";
import { requireAdmin } from "@/lib/auth";
import { listDriverOptions } from "@/lib/drivers";
import { MOTO_ENABLED } from "@/lib/features";

export const metadata: Metadata = { title: "Yeni etkinlik" };

export default async function NewEventPage() {
  await requireAdmin();
  const drivers = await listDriverOptions();
  return (
    <>
      <BackLink href="/admin/events">Takvim & sonuçlar</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni etkinlik</h1>
      <EventForm
        drivers={drivers}
        initial={{
          slug: "",
          kind: "race",
          discipline: MOTO_ENABLED ? "moto" : "auto",
          starts_at: "",
          ends_at: "",
          venue: "",
          city: "",
          country: "TR",
          title_tr: "",
          title_en: "",
          summary_tr: "",
          summary_en: "",
          body_tr: "",
          body_en: "",
          registration_url: "",
          image_id: null,
          track_length_m: "",
          track_turns: "",
          laps: "",
          broadcast_tr: "",
          broadcast_en: "",
          stream_url: "",
          reg_open: false,
          reg_capacity: "",
          reg_price: "",
          reg_deadline: "",
          is_active: true,
          sessions: [],
          results: [],
        }}
      />
    </>
  );
}
