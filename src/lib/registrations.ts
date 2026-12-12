import "server-only";
import { randomInt } from "node:crypto";
import type { Locale } from "@/i18n/config";
import { query, withTransaction } from "./db";

/* Event registration, paid by bank transfer and confirmed by hand in the admin panel. */

export const REG_STATUSES = ["pending", "paid", "waitlist", "cancelled"] as const;
export type RegStatus = (typeof REG_STATUSES)[number];
export const isRegStatus = (v: unknown): v is RegStatus => typeof v === "string" && (REG_STATUSES as readonly string[]).includes(v);

export const EXPERIENCE = ["beginner", "intermediate", "advanced", "racer"] as const;
export type Experience = (typeof EXPERIENCE)[number];
export const isExperience = (v: unknown): v is Experience => typeof v === "string" && (EXPERIENCE as readonly string[]).includes(v);

export type RegistrationInput = {
  name: string;
  email: string;
  phone: string;
  vehicle: string;
  experience: Experience;
  emergency_name: string;
  emergency_phone: string;
  notes: string;
};

export type Registration = RegistrationInput & {
  id: number;
  event_id: number;
  code: string;
  token: string;
  status: RegStatus;
  locale: Locale;
  amount: number | null;
  admin_note: string;
  created_at: Date;
  status_at: Date;
};

/** Registration settings of an event plus how many places are taken (fresh, not cached). */
export type RegistrationState = {
  open: boolean;
  capacity: number | null;
  price: number | null;
  deadline: Date | null;
  taken: number;
  waitlist: number;
};

/** Places count once registered (pending payment or paid); waitlist and cancelled do not. */
const TAKEN = "status IN ('pending', 'paid')";

export async function getRegistrationState(eventId: number): Promise<RegistrationState | null> {
  const { rows } = await query<RegistrationState>(
    `SELECT e.reg_open AS open, e.reg_capacity AS capacity, e.reg_price AS price, e.reg_deadline AS deadline,
            (SELECT count(*)::int FROM registrations r WHERE r.event_id = e.id AND r.${TAKEN}) AS taken,
            (SELECT count(*)::int FROM registrations r WHERE r.event_id = e.id AND r.status = 'waitlist') AS waitlist
       FROM events e WHERE e.id = $1 AND e.is_active`,
    [eventId],
  );
  return rows[0] ?? null;
}

/** Whether the form should be offered right now. */
export function registrationOpen(s: RegistrationState | null, eventStart: Date | number, now: number) {
  if (!s?.open) return false;
  if (s.deadline && new Date(s.deadline).getTime() < now) return false;
  return new Date(eventStart).getTime() > now;
}

// No 0/O, 1/I/L: easy to read out and type into a bank form.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const newCode = () => `LB-${Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

export type RegisterResult =
  | { ok: true; registration: Registration; created: true }
  | { ok: true; registration: Registration; created: false }
  | { ok: false; reason: "closed" | "notfound" };

/**
 * Registers someone for an event. The event row is locked so two people can't take the last place.
 * Free events are confirmed at once; when the event is full the registration goes on the waitlist.
 * If the same e-mail already has an active registration, that one is returned instead (created: false).
 */
export async function register(eventId: number, input: RegistrationInput, locale: Locale): Promise<RegisterResult> {
  return withTransaction(async (q) => {
    const { rows: ev } = await q(
      `SELECT starts_at, reg_open, reg_capacity, reg_price, reg_deadline FROM events WHERE id = $1 AND is_active FOR UPDATE`,
      [eventId],
    );
    if (!ev[0]) return { ok: false, reason: "notfound" } as const;
    const e = ev[0] as { starts_at: Date; reg_open: boolean; reg_capacity: number | null; reg_price: number | null; reg_deadline: Date | null };
    const now = Date.now();
    if (!e.reg_open || new Date(e.starts_at).getTime() <= now || (e.reg_deadline && new Date(e.reg_deadline).getTime() < now))
      return { ok: false, reason: "closed" } as const;

    const { rows: dup } = await q(
      `SELECT * FROM registrations WHERE event_id = $1 AND lower(email) = lower($2) AND status <> 'cancelled' LIMIT 1`,
      [eventId, input.email],
    );
    if (dup[0]) return { ok: true, registration: dup[0] as Registration, created: false } as const;

    const { rows: cnt } = await q(`SELECT count(*)::int AS n FROM registrations WHERE event_id = $1 AND ${TAKEN}`, [eventId]);
    const full = e.reg_capacity !== null && (cnt[0] as { n: number }).n >= e.reg_capacity;
    const free = !e.reg_price;
    const status: RegStatus = full ? "waitlist" : free ? "paid" : "pending";

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = newCode();
      const { rows } = await q(
        `INSERT INTO registrations (event_id, code, status, name, email, phone, vehicle, experience, emergency_name, emergency_phone, notes, locale, amount)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (code) DO NOTHING RETURNING *`,
        [eventId, code, status, input.name, input.email.toLowerCase(), input.phone, input.vehicle, input.experience,
         input.emergency_name, input.emergency_phone, input.notes, locale, e.reg_price],
      );
      if (rows[0]) return { ok: true, registration: rows[0] as Registration, created: true } as const;
    }
    throw new Error("Could not create a unique registration code");
  });
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type RegistrationView = Registration & { event_slug: string; event_title: string; starts_at: Date; ends_at: Date | null; venue: string; city: string };

/** The participant's own registration, by the secret token in their link. */
export async function getRegistrationByToken(token: string, locale: Locale) {
  if (!UUID_RE.test(token)) return null;
  const { rows } = await query<RegistrationView>(
    `SELECT r.*, e.slug AS event_slug, e.title_${locale} AS event_title, e.starts_at, e.ends_at, e.venue, e.city
       FROM registrations r JOIN events e ON e.id = r.event_id WHERE r.token = $1`,
    [token],
  );
  return rows[0] ?? null;
}

/* ---------- Admin ---------- */

export type AdminRegistration = Registration & { event_title: string; event_slug: string; starts_at: Date };

export async function listRegistrations(eventId?: number) {
  const { rows } = await query<AdminRegistration>(
    `SELECT r.*, e.title_tr AS event_title, e.slug AS event_slug, e.starts_at
       FROM registrations r JOIN events e ON e.id = r.event_id
      ${eventId ? "WHERE r.event_id = $1" : ""}
      ORDER BY e.starts_at DESC, CASE r.status WHEN 'pending' THEN 0 WHEN 'paid' THEN 1 WHEN 'waitlist' THEN 2 ELSE 3 END, r.created_at`,
    eventId ? [eventId] : [],
  );
  return rows;
}

export type RegistrationEventSummary = {
  id: number;
  title: string;
  starts_at: Date;
  reg_open: boolean;
  reg_capacity: number | null;
  reg_price: number | null;
  pending: number;
  paid: number;
  waitlist: number;
  cancelled: number;
};

/** Events that take registrations or have any, with counts per status. */
export async function listRegistrationEvents() {
  const { rows } = await query<RegistrationEventSummary>(
    `SELECT e.id, e.title_tr AS title, e.starts_at, e.reg_open, e.reg_capacity, e.reg_price,
            count(r.*) FILTER (WHERE r.status = 'pending')::int   AS pending,
            count(r.*) FILTER (WHERE r.status = 'paid')::int      AS paid,
            count(r.*) FILTER (WHERE r.status = 'waitlist')::int  AS waitlist,
            count(r.*) FILTER (WHERE r.status = 'cancelled')::int AS cancelled
       FROM events e LEFT JOIN registrations r ON r.event_id = e.id
      GROUP BY e.id
     HAVING e.reg_open OR count(r.*) > 0
      ORDER BY e.starts_at DESC`,
  );
  return rows;
}

export async function getRegistration(id: number) {
  if (!Number.isInteger(id)) return null;
  const { rows } = await query<AdminRegistration>(
    `SELECT r.*, e.title_tr AS event_title, e.slug AS event_slug, e.starts_at
       FROM registrations r JOIN events e ON e.id = r.event_id WHERE r.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

/** Changes the status; returns the registration as it was before, or null if nothing changed. */
export async function setRegistrationStatus(id: number, status: RegStatus) {
  const before = await getRegistration(id);
  if (!before || before.status === status) return null;
  await query("UPDATE registrations SET status = $1, status_at = now() WHERE id = $2", [status, id]);
  return before;
}

export async function setAdminNote(id: number, note: string) {
  await query("UPDATE registrations SET admin_note = $1 WHERE id = $2", [note.slice(0, 1000), id]);
}

export async function deleteRegistration(id: number) {
  await query("DELETE FROM registrations WHERE id = $1", [id]);
}

export async function pendingRegistrationCount() {
  const { rows } = await query<{ n: number }>("SELECT count(*)::int AS n FROM registrations WHERE status = 'pending'");
  return rows[0]?.n ?? 0;
}
