/** GET /api/health — liveness check for uptime monitors and load balancers. */
export function GET() {
  return Response.json({ status: "ok", time: new Date().toISOString() });
}
