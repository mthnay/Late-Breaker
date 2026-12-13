import { requireAdmin } from "@/lib/auth";
import { MARKETING, marketingAudience, type MarketingKind } from "@/lib/members";
import { site } from "@/lib/site";

/** CSV of verified members who allowed one kind of marketing message, with the link to change their permissions. */
export async function GET(request: Request) {
  await requireAdmin("admin");
  const kind = new URL(request.url).searchParams.get("kind") as MarketingKind;
  if (!MARKETING.includes(kind)) return new Response("unknown kind", { status: 400 });
  const rows = await marketingAudience(kind);
  const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    ["email", "name", "language", "manage_permissions_url"].join(","),
    ...rows.map((m) => [m.email, m.display_name, m.locale, `${site.url.replace(/\/$/, "")}/${m.locale}/account/settings`].map(cell).join(",")),
  ];
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="members-${kind}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
