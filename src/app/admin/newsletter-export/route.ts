import { requireAdmin } from "@/lib/auth";
import { listSubscribers } from "@/lib/newsletter";
import { site } from "@/lib/site";

/** CSV of newsletter subscribers with a personal unsubscribe link for each. */
export async function GET() {
  await requireAdmin("admin");
  const rows = await listSubscribers();
  const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    ["email", "language", "signed_up", "unsubscribe_url"].join(","),
    ...rows.map((s) =>
      [s.email, s.locale, new Date(s.created_at).toISOString(), `${site.url}/${s.locale}/newsletter?token=${s.token}`].map(cell).join(","),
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
