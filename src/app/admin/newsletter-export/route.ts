import { requireAdmin } from "@/lib/auth";
import { listConfirmedSubscribers } from "@/lib/newsletter";
import { site } from "@/lib/site";

/** CSV of confirmed newsletter subscribers with a personal unsubscribe link for each. */
export async function GET() {
  await requireAdmin("admin");
  const rows = await listConfirmedSubscribers();
  const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    ["email", "language", "confirmed_at", "unsubscribe_url"].join(","),
    ...rows.map((s) =>
      [s.email, s.locale, new Date(s.confirmed_at!).toISOString(), `${site.url}/${s.locale}/newsletter?token=${s.token}`].map(cell).join(","),
    ),
  ];
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="newsletter-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
