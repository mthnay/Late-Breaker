import "server-only";
import { query } from "./db";

/* Numbers for the admin home page. One round trip per block, all fresh (no cache). */

export type DashboardCounts = {
  newRequests: number;
  pendingRegs: number;
  overdueRegs: number;
  waitlistRegs: number;
  subscribers: number;
  unconfirmedSubscribers: number;
  viewsWeek: number;
  viewsPrevWeek: number;
  members: number;
  membersWeek: number;
  unverifiedMembers: number;
};

const TZ = "Europe/Istanbul";

export async function getDashboardCounts(paymentDays: number): Promise<DashboardCounts> {
  const { rows } = await query<DashboardCounts>(
    `SELECT
       (SELECT count(*)::int FROM contact_requests WHERE status = 'new') AS "newRequests",
       (SELECT count(*)::int FROM registrations r JOIN events e ON e.id = r.event_id
         WHERE r.status = 'pending' AND e.starts_at > now()) AS "pendingRegs",
       (SELECT count(*)::int FROM registrations r JOIN events e ON e.id = r.event_id
         WHERE r.status = 'pending' AND e.starts_at > now() AND coalesce(r.amount, 0) > 0
           AND r.status_at + make_interval(days => $1::int) < now()) AS "overdueRegs",
       (SELECT count(*)::int FROM registrations r JOIN events e ON e.id = r.event_id
         WHERE r.status = 'waitlist' AND e.starts_at > now()) AS "waitlistRegs",
       (SELECT count(*)::int FROM newsletter_subscribers WHERE confirmed_at IS NOT NULL) AS subscribers,
       (SELECT count(*)::int FROM newsletter_subscribers WHERE confirmed_at IS NULL) AS "unconfirmedSubscribers",
       (SELECT coalesce(sum(views), 0)::int FROM stats_pages
         WHERE day > (now() AT TIME ZONE '${TZ}')::date - 7) AS "viewsWeek",
       (SELECT coalesce(sum(views), 0)::int FROM stats_pages
         WHERE day > (now() AT TIME ZONE '${TZ}')::date - 14 AND day <= (now() AT TIME ZONE '${TZ}')::date - 7) AS "viewsPrevWeek",
       (SELECT count(*)::int FROM members) AS members,
       (SELECT count(*)::int FROM members WHERE created_at > now() - interval '7 days') AS "membersWeek",
       (SELECT count(*)::int FROM members WHERE email_verified_at IS NULL) AS "unverifiedMembers"`,
    [paymentDays],
  );
  return rows[0];
}

export type DashboardEvent = {
  id: number;
  slug: string;
  title: string;
  starts_at: Date;
  city: string;
  reg_open: boolean;
  reg_capacity: number | null;
  taken: number;
  pending: number;
  waitlist: number;
};

/** The next few active events, with registration numbers. */
export async function upcomingEvents(limit = 5) {
  const { rows } = await query<DashboardEvent>(
    `SELECT e.id, e.slug, e.title_tr AS title, e.starts_at, e.city, e.reg_open, e.reg_capacity,
            count(r.*) FILTER (WHERE r.status IN ('pending', 'paid'))::int AS taken,
            count(r.*) FILTER (WHERE r.status = 'pending')::int AS pending,
            count(r.*) FILTER (WHERE r.status = 'waitlist')::int AS waitlist
       FROM events e LEFT JOIN registrations r ON r.event_id = e.id
      WHERE e.is_active AND coalesce(e.ends_at, e.starts_at) > now()
      GROUP BY e.id ORDER BY e.starts_at LIMIT $1`,
    [limit],
  );
  return rows;
}

export type DashboardRequest = { id: string; name: string; service_slug: string; service_title: string | null; created_at: Date };

export async function latestNewRequests(limit = 5) {
  const { rows } = await query<DashboardRequest>(
    `SELECT r.id, r.name, r.service_slug, s.title_tr AS service_title, r.created_at
       FROM contact_requests r LEFT JOIN services s ON s.slug = r.service_slug
      WHERE r.status = 'new' ORDER BY r.created_at DESC LIMIT $1`,
    [limit],
  );
  return rows;
}

export type DashboardRegistration = { id: number; code: string; name: string; status: string; created_at: Date; event_id: number; event_title: string };

export async function latestRegistrations(limit = 5) {
  const { rows } = await query<DashboardRegistration>(
    `SELECT r.id, r.code, r.name, r.status, r.created_at, r.event_id, e.title_tr AS event_title
       FROM registrations r JOIN events e ON e.id = r.event_id ORDER BY r.created_at DESC LIMIT $1`,
    [limit],
  );
  return rows;
}
