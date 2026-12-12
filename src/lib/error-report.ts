import "server-only";
import { sendMail, smtpConfigured, esc } from "./mailer";
import { getSettingsFresh } from "./settings";
import { site } from "./site";

/**
 * Server error alerts (called from src/instrumentation.ts → onRequestError).
 *
 * - Always writes one structured `[error]` line to the server log.
 * - E-mails ERROR_ALERT_EMAIL (or, if unset, the panel's notification address) when SMTP is set up.
 * - POSTs to ERROR_WEBHOOK_URL when set (Slack/Discord/Teams-style incoming webhook; body has `text` and `content`).
 *
 * Alerts are throttled in memory: the same error at most once per SAME_ERROR_MINUTES,
 * and no more than MAX_PER_HOUR alerts in total, so a broken page cannot flood an inbox.
 * Request headers (cookies!) and query strings (tokens) are never included.
 */

export type ErrorRequest = { path: string; method: string; headers: Record<string, string | string[] | undefined> };
export type ErrorContext = { routePath?: string; routeType?: string; renderSource?: string };

export const SAME_ERROR_MINUTES = 30;
export const MAX_PER_HOUR = 10;

const lastSent = new Map<string, number>();
let windowStart = 0;
let windowCount = 0;
let suppressed = 0;

/** Errors Next.js uses for control flow (redirect(), notFound(), dynamic bail-outs) are not failures. */
export function isControlFlow(err: unknown) {
  const digest = typeof err === "object" && err !== null && "digest" in err ? String(err.digest) : "";
  return /^(NEXT_REDIRECT|NEXT_NOT_FOUND|NEXT_HTTP_ERROR_FALLBACK|DYNAMIC_SERVER_USAGE|BAILOUT_TO_CLIENT_SIDE_RENDERING|HANGING_PROMISE_REJECTION)/.test(
    digest,
  );
}

/** Returns true when an alert may go out now, and records it. Exported for tests. */
export function shouldAlert(signature: string, now = Date.now()) {
  if (now - windowStart >= 3_600_000) {
    windowStart = now;
    windowCount = 0;
  }
  const last = lastSent.get(signature);
  if (last !== undefined && now - last < SAME_ERROR_MINUTES * 60_000) return false;
  if (windowCount >= MAX_PER_HOUR) return false;
  lastSent.set(signature, now);
  windowCount++;
  if (lastSent.size > 500) lastSent.delete(lastSent.keys().next().value!);
  return true;
}

export function resetAlertThrottle() {
  lastSent.clear();
  windowStart = 0;
  windowCount = 0;
  suppressed = 0;
}

export async function reportRequestError(err: unknown, request: ErrorRequest, context: ErrorContext) {
  if (isControlFlow(err)) return;

  const e = err instanceof Error ? err : new Error(String(err));
  const digest = typeof err === "object" && err !== null && "digest" in err ? String(err.digest) : undefined;
  const path = request.path.split("?")[0];
  const route = context.routePath ?? path;
  const kind = context.routeType ?? "unknown";

  console.error(
    "[error]",
    JSON.stringify({ time: new Date().toISOString(), method: request.method, path, route, kind, digest, message: e.message }),
  );

  const signature = `${route}|${kind}|${e.message.slice(0, 200)}`;
  if (!shouldAlert(signature)) {
    suppressed++;
    return;
  }
  const skipped = suppressed;
  suppressed = 0;

  const when = new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
  const stack = (e.stack ?? "").split("\n").slice(0, 8).join("\n");
  const lines = [
    `${site.name}: sunucu hatası`,
    `Zaman: ${when}`,
    `İstek: ${request.method} ${path}`,
    `Rota: ${route} (${kind})`,
    digest ? `Digest: ${digest}` : "",
    `Hata: ${e.message}`,
    skipped ? `(Bundan önce ${skipped} uyarı sınır nedeniyle gönderilmedi.)` : "",
  ].filter(Boolean);

  const jobs: Promise<unknown>[] = [];

  const webhook = process.env.ERROR_WEBHOOK_URL;
  if (webhook) {
    const text = lines.join("\n");
    jobs.push(
      fetch(webhook, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, content: text.slice(0, 1900) }),
        signal: AbortSignal.timeout(5000),
      }).then((r) => {
        if (!r.ok) throw new Error(`webhook HTTP ${r.status}`);
      }),
    );
  }

  if (smtpConfigured()) {
    jobs.push(
      (async () => {
        let to = process.env.ERROR_ALERT_EMAIL;
        if (!to) {
          // The database may be what is failing; then there is simply no fallback address.
          to = await getSettingsFresh().then((s) => s.notify_email, () => undefined);
        }
        if (!to) return;
        await sendMail({
          to,
          subject: `[${site.name}] Sunucu hatası: ${e.message.slice(0, 80)}`,
          text: `${lines.join("\n")}\n\n${stack}`,
          html: `<div style="font-family:system-ui,sans-serif;font-size:14px;color:#0f172a;max-width:640px">
  <h2 style="margin:0 0 12px">Sunucu hatası</h2>
  ${lines
    .slice(1)
    .map((l) => `<p style="margin:4px 0">${esc(l)}</p>`)
    .join("")}
  <pre style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;font-size:12px;overflow:auto">${esc(stack)}</pre>
  <p style="color:#94a3b8;font-size:12px">Aynı hata ${SAME_ERROR_MINUTES} dakikada en fazla bir kez, toplamda saatte en fazla ${MAX_PER_HOUR} uyarı gönderilir.</p>
</div>`,
        });
      })(),
    );
  }

  const results = await Promise.allSettled(jobs);
  for (const r of results) {
    if (r.status === "rejected") console.error("[error] alert could not be sent:", (r.reason as Error)?.message ?? r.reason);
  }
}
