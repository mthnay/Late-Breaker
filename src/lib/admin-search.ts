import "server-only";
import { likePattern } from "./activity";
import type { Role } from "./auth";
import { query } from "./db";

/** One search box over everything editable in the panel. Personal data (members, requests…) only for admins. */

export type SearchHit = { href: string; title: string; meta: string };
export type SearchGroup = { title: string; hits: SearchHit[] };

type Source = {
  title: string;
  adminOnly?: boolean;
  sql: string; // $1 = LIKE pattern; must return href, title, meta
};

const SOURCES: Source[] = [
  {
    title: "Haberler",
    sql: `SELECT '/admin/news/' || id AS href, title_tr AS title, status || ' · ' || to_char(published_at, 'DD.MM.YYYY') AS meta
            FROM posts WHERE title_tr ILIKE $1 OR title_en ILIKE $1 OR slug ILIKE $1 ORDER BY published_at DESC LIMIT 8`,
  },
  {
    title: "Etkinlikler",
    sql: `SELECT '/admin/events/' || id AS href, title_tr AS title, to_char(starts_at, 'DD.MM.YYYY') || coalesce(' · ' || nullif(city, ''), '') AS meta
            FROM events WHERE title_tr ILIKE $1 OR title_en ILIKE $1 OR city ILIKE $1 OR slug ILIKE $1 ORDER BY starts_at DESC LIMIT 8`,
  },
  {
    title: "Üye bülteni",
    sql: `SELECT '/admin/bulletins/' || id AS href, title_tr AS title, to_char(published_at, 'DD.MM.YYYY') AS meta
            FROM member_bulletins WHERE title_tr ILIKE $1 OR title_en ILIKE $1 OR slug ILIKE $1 ORDER BY published_at DESC LIMIT 8`,
  },
  {
    title: "F1 pilotları",
    sql: `SELECT '/admin/f1-drivers/' || driver_id AS href, driver_id AS title, 'pilot notu' AS meta
            FROM f1_driver_notes WHERE driver_id ILIKE $1 ORDER BY driver_id LIMIT 8`,
  },
  {
    title: "Takım",
    sql: `SELECT '/admin/team/' || id AS href, first_name || ' ' || last_name AS title, coalesce(nullif(role_tr, ''), 'pilot') AS meta
            FROM drivers WHERE first_name || ' ' || last_name ILIKE $1 ORDER BY sort_order LIMIT 8`,
  },
  {
    title: "Takip edilen sporcular",
    sql: `SELECT '/admin/athletes/' || id AS href, name AS title, coalesce(nullif(series, ''), discipline) AS meta
            FROM athletes WHERE name ILIKE $1 OR team_name ILIKE $1 ORDER BY sort_order LIMIT 8`,
  },
  {
    title: "Sponsorlar",
    sql: `SELECT '/admin/sponsors/' || id AS href, name AS title, tier AS meta FROM sponsors WHERE name ILIKE $1 ORDER BY sort_order LIMIT 8`,
  },
  {
    title: "Galeri",
    sql: `SELECT '/admin/gallery/' || id AS href, title_tr AS title, to_char(taken_on, 'DD.MM.YYYY') AS meta
            FROM albums WHERE title_tr ILIKE $1 OR title_en ILIKE $1 ORDER BY taken_on DESC LIMIT 8`,
  },
  {
    title: "Üyeler",
    adminOnly: true,
    sql: `SELECT '/admin/members/' || id AS href, email AS title,
                 coalesce(nullif(display_name, ''), '—') || CASE WHEN email_verified_at IS NULL THEN ' · doğrulanmadı' ELSE '' END AS meta
            FROM members WHERE email ILIKE $1 OR display_name ILIKE $1 ORDER BY created_at DESC LIMIT 8`,
  },
  {
    title: "Talepler",
    adminOnly: true,
    sql: `SELECT '/admin/requests/' || id AS href, name AS title, email || ' · ' || to_char(created_at, 'DD.MM.YYYY') AS meta
            FROM contact_requests WHERE name ILIKE $1 OR email ILIKE $1 OR company ILIKE $1 ORDER BY created_at DESC LIMIT 8`,
  },
  {
    title: "Etkinlik kayıtları",
    adminOnly: true,
    sql: `SELECT '/admin/registrations?event=' || event_id AS href, name AS title, code || ' · ' || email AS meta
            FROM registrations WHERE name ILIKE $1 OR email ILIKE $1 OR code ILIKE $1 ORDER BY id DESC LIMIT 8`,
  },
  {
    title: "Bülten aboneleri",
    adminOnly: true,
    sql: `SELECT '/admin/newsletter' AS href, email AS title, CASE WHEN confirmed_at IS NULL THEN 'onay bekliyor' ELSE 'onaylı' END AS meta
            FROM newsletter_subscribers WHERE email ILIKE $1 ORDER BY id DESC LIMIT 8`,
  },
  {
    title: "Gönderilen e-postalar",
    adminOnly: true,
    sql: `SELECT '/admin/campaigns/' || id AS href, subject_tr AS title, status || ' · ' || to_char(created_at, 'DD.MM.YYYY') AS meta
            FROM email_campaigns WHERE subject_tr ILIKE $1 OR subject_en ILIKE $1 ORDER BY created_at DESC LIMIT 8`,
  },
];

export async function adminSearch(q: string, role: Role): Promise<SearchGroup[]> {
  const term = q.trim().slice(0, 100);
  if (term.length < 2) return [];
  const pattern = likePattern(term);
  const groups = await Promise.all(
    SOURCES.filter((s) => !s.adminOnly || role === "admin").map(async (s) => {
      try {
        const { rows } = await query<SearchHit>(s.sql, [pattern]);
        return { title: s.title, hits: rows };
      } catch (err) {
        console.error(`[admin-search] ${s.title} failed`, err);
        return { title: s.title, hits: [] };
      }
    }),
  );
  return groups.filter((g) => g.hits.length > 0);
}
