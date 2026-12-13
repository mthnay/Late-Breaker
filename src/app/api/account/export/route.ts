import { exportMember, getMember } from "@/lib/members";

/** "Download my data": everything kept about the signed-in member, as JSON. */
export async function GET() {
  const m = await getMember();
  if (!m) return Response.json({ error: "not signed in" }, { status: 401 });
  const body = JSON.stringify(await exportMember(m), null, 2);
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="late-breaker-account.json"',
      "Cache-Control": "no-store",
    },
  });
}
