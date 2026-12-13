import "server-only";

/**
 * In-process timer for the hourly jobs (registration reminders, waitlist catch-up, interrupted e-mail sends).
 * Started once per server from src/instrumentation.ts. Set JOBS_DISABLED=1 to turn it off,
 * for example when an external cron calls /api/cron instead (see README).
 */
const HOUR = 3_600_000;
const g = globalThis as unknown as { __lbScheduler?: NodeJS.Timeout };

export async function runScheduledJobs() {
  const { runRegistrationJobs } = await import("./registration-jobs");
  const { resumeCampaigns } = await import("./campaigns");
  return { registrations: await runRegistrationJobs(), campaigns: await resumeCampaigns() };
}

export function startScheduler() {
  if (g.__lbScheduler || process.env.JOBS_DISABLED === "1" || !process.env.DATABASE_URL) return;
  const tick = () =>
    runScheduledJobs().catch((err) => console.error("[jobs] failed:", (err as Error).message));
  // First run shortly after start-up (not during it), then every hour.
  setTimeout(tick, 60_000).unref();
  g.__lbScheduler = setInterval(tick, HOUR);
  g.__lbScheduler.unref();
}
