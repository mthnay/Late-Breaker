import "server-only";
import { query } from "./db";

export const REQUEST_STATUSES = ["new", "read", "archived"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const isRequestStatus = (v: unknown): v is RequestStatus =>
  typeof v === "string" && (REQUEST_STATUSES as readonly string[]).includes(v);

export type ContactRequest = {
  id: string;
  created_at: Date;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  service_slug: string;
  service_title: string | null;
  details: string | null;
  message: string;
  locale: string | null;
  ip: string | null;
  status: RequestStatus;
};

export async function insertRequest(r: {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  service: string;
  details?: string;
  message: string;
  locale?: string;
  ip?: string;
}) {
  const { rows } = await query<{ id: string }>(
    `INSERT INTO contact_requests (name, email, phone, company, service_slug, details, message, locale, ip)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
    [r.name, r.email, r.phone ?? null, r.company ?? null, r.service, r.details ?? null, r.message, r.locale ?? null, r.ip ?? null],
  );
  return rows[0].id;
}

const SELECT = `SELECT r.*, s.title_tr AS service_title
                  FROM contact_requests r LEFT JOIN services s ON s.slug = r.service_slug`;

export const PAGE_SIZE = 25;

export async function listRequests(status: RequestStatus | "all", page: number) {
  const where = status === "all" ? "" : "WHERE r.status = $3";
  const params: unknown[] = [PAGE_SIZE, (page - 1) * PAGE_SIZE];
  if (status !== "all") params.push(status);
  const [{ rows }, total] = await Promise.all([
    query<ContactRequest>(`${SELECT} ${where} ORDER BY r.created_at DESC LIMIT $1 OFFSET $2`, params),
    query<{ count: string }>(
      `SELECT count(*) FROM contact_requests r ${status === "all" ? "" : "WHERE r.status = $1"}`,
      status === "all" ? [] : [status],
    ),
  ]);
  return { rows, total: Number(total.rows[0].count) };
}

export async function countByStatus() {
  const { rows } = await query<{ status: RequestStatus; count: string }>(
    "SELECT status, count(*) FROM contact_requests GROUP BY status",
  );
  const counts: Record<RequestStatus | "all", number> = { all: 0, new: 0, read: 0, archived: 0 };
  for (const r of rows) {
    counts[r.status] = Number(r.count);
    counts.all += Number(r.count);
  }
  return counts;
}

export async function getRequest(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { rows } = await query<ContactRequest>(`${SELECT} WHERE r.id = $1`, [id]);
  return rows[0] ?? null;
}

export async function setRequestStatus(id: string, status: RequestStatus) {
  await query("UPDATE contact_requests SET status = $1 WHERE id = $2", [status, id]);
}

export async function deleteRequest(id: string) {
  await query("DELETE FROM contact_requests WHERE id = $1", [id]);
}
