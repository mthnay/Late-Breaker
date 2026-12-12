import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import EventForm from "@/components/admin/EventForm";
import { requireAdmin } from "@/lib/auth";
import { listDriverOptions } from "@/lib/drivers";
import { events, listResultsForEdit, listSessionsForEdit } from "@/lib/events";
import { toLocalInput } from "@/lib/time";

export const metadata: Metadata = { title: "Etkinliği düzenle" };

export default async function EditEventPage({ params }: PageProps<"/admin/events/[id]">) {
  await requireAdmin();
  const event = await events.get(Number((await params).id));
  if (!event) notFound();
  const [results, sessions, drivers] = await Promise.all([listResultsForEdit(event.id), listSessionsForEdit(event.id), listDriverOptions()]);
  return (
    <>
      <BackLink href="/admin/events">Takvim & sonuçlar</BackLink>
      <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{event.title_tr}</h1>
        {(event.reg_open) && (
          <a href={`/admin/registrations?event=${event.id}`} className="text-sm text-brand-600 hover:underline">
            Kayıtlar →
          </a>
        )}
        {event.is_active && (
          <a href={`/tr/calendar/${event.slug}`} target="_blank" className="text-sm text-brand-600 hover:underline">
            Sitede gör ↗
          </a>
        )}
      </div>
      <EventForm
        drivers={drivers}
        initial={{
          ...event,
          starts_at: toLocalInput(event.starts_at),
          ends_at: toLocalInput(event.ends_at),
          track_length_m: event.track_length_m ?? "",
          track_turns: event.track_turns ?? "",
          laps: event.laps ?? "",
          reg_capacity: event.reg_capacity ?? "",
          reg_price: event.reg_price ?? "",
          reg_deadline: toLocalInput(event.reg_deadline),
          sessions: sessions.map((s) => ({
            kind: s.kind,
            label_tr: s.label_tr,
            label_en: s.label_en,
            starts_at: toLocalInput(s.starts_at),
            ends_at: toLocalInput(s.ends_at),
          })),
          results: results.map(({ id: _id, ...r }) => r), // eslint-disable-line @typescript-eslint/no-unused-vars
        }}
      />
    </>
  );
}
