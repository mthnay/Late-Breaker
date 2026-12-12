import "server-only";
import { smtpConfigured } from "./mailer";
import { notifyWaitlistPromoted, sendRegistrationMail } from "./registration-mail";
import {
  claimEventReminders,
  claimPaymentReminders,
  eventsWithWaitlist,
  fillOpenPlaces,
  releaseReminder,
} from "./registrations";
import { getSettingsFresh } from "./settings";

/**
 * Fills free places of an event from its waitlist and tells everyone involved.
 * Call it whenever places may have opened up: a cancellation, a deletion, a bigger capacity.
 */
export async function promoteWaitlist(eventId: number) {
  const promoted = await fillOpenPlaces(eventId);
  if (!promoted.length) return promoted;
  console.info(`[registrations] waitlist → ${promoted.map((r) => `${r.code}:${r.status}`).join(", ")} (event ${eventId})`);
  // Free events go straight to "paid"; the "paid" mail says the place is confirmed.
  await Promise.all(promoted.map((r) => sendRegistrationMail(r, r.status)));
  await notifyWaitlistPromoted(promoted);
  return promoted;
}

export type JobReport = { promoted: number; paymentReminders: number; eventReminders: number };

/**
 * The scheduled work: waitlist catch-up, payment reminders, day-before reminders.
 * Safe to run often and on several servers at once: every step claims its rows atomically.
 */
export async function runRegistrationJobs(): Promise<JobReport> {
  const report: JobReport = { promoted: 0, paymentReminders: 0, eventReminders: 0 };

  for (const id of await eventsWithWaitlist()) report.promoted += (await promoteWaitlist(id)).length;

  // Without SMTP the reminders could not be sent; leave them unclaimed for when it is set up.
  if (!smtpConfigured()) return report;

  const days = Number((await getSettingsFresh()).payment_days) || 3;
  for (const reg of await claimPaymentReminders(days)) {
    if (await sendRegistrationMail(reg, "payment_reminder")) report.paymentReminders++;
    else await releaseReminder(reg.id, "payment");
  }
  for (const reg of await claimEventReminders()) {
    if (await sendRegistrationMail(reg, "event_reminder")) report.eventReminders++;
    else await releaseReminder(reg.id, "event");
  }

  if (report.promoted || report.paymentReminders || report.eventReminders) console.info("[registrations] jobs", JSON.stringify(report));
  return report;
}
