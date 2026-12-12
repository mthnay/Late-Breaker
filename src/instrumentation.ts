import type { Instrumentation } from "next";

/** Starts the hourly background jobs on a running server (not during `next build`). */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { startScheduler } = await import("./lib/scheduler");
  startScheduler();
}

/** Server errors → log line + optional e-mail / webhook alert (see src/lib/error-report.ts). */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { reportRequestError } = await import("./lib/error-report");
    await reportRequestError(err, request, context);
  } catch (reportErr) {
    // Reporting must never make things worse.
    console.error("[error] reporter failed:", reportErr);
  }
};
