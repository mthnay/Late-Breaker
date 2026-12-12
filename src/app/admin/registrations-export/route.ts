import { requireAdmin } from "@/lib/auth";
import { listRegistrations } from "@/lib/registrations";

/** CSV of one event's registrations (Excel-friendly: UTF-8 with BOM). */
export async function GET(request: Request) {
  await requireAdmin("admin");
  const eventId = Number(new URL(request.url).searchParams.get("event"));
  if (!Number.isInteger(eventId) || eventId <= 0) return new Response("event?", { status: 400 });
  const rows = await listRegistrations(eventId);
  // Leading =, +, -, @ would run as formulas in spreadsheets.
  const cell = (v: unknown) => `"${String(v ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const head = ["code", "status", "name", "email", "phone", "vehicle", "experience", "emergency_name", "emergency_phone", "notes", "amount_try", "language", "registered_at"];
  const lines = [
    head.join(","),
    ...rows.map((r) =>
      [r.code, r.status, r.name, r.email, r.phone, r.vehicle, r.experience, r.emergency_name, r.emergency_phone, r.notes, r.amount ?? "", r.locale, new Date(r.created_at).toISOString()]
        .map(cell)
        .join(","),
    ),
  ];
  const slug = rows[0]?.event_slug ?? `event-${eventId}`;
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="registrations-${slug}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
