import "server-only";
import type { QueryResultRow } from "pg";
import { logFromSession } from "./activity";
import { query } from "./db";

/** Turkish names for the activity log. */
const TABLE_LABEL: Record<string, string> = {
  riders: "Sporcu",
  albums: "Galeri albümü",
  post_templates: "Haber şablonu",
  gossip_items: "Dedikodu",
  videos: "Video",
  series: "Seri",
  posts: "Haber",
  weekly_papers: "Haftalık gazete",
  sponsors: "Sponsor",
  sponsor_packages: "Sponsorluk paketi",
  ads: "Reklam",
  events: "Etkinlik",
  f1_driver_notes: "F1 pilotu",
  f1_circuit_notes: "F1 pisti",
  athletes: "Takip edilen sporcu",
  drivers: "Takım pilotu",
  quiz_drivers: "Test pilotu",
  quiz_questions: "Test sorusu",
  member_bulletins: "Üye bülteni",
};
const TITLE_KEYS = ["title_tr", "name_tr", "name", "title", "full_name", "question_tr", "driver_id", "circuit_id", "slug", "url"];
const titleOf = (row: Record<string, unknown> | undefined, id?: number) => {
  for (const k of TITLE_KEYS) if (row && typeof row[k] === "string" && row[k]) return String(row[k]);
  return id ? `#${id}` : "";
};

/** query() or a transaction's client.query. */
type Querier = (text: string, params?: unknown[]) => Promise<{ rows: QueryResultRow[] }>;

/**
 * Admin CRUD for a simple table with id, is_active and updated_at columns.
 * Table and column names come from code, never from user input.
 */
export function crud<Row extends QueryResultRow & { id: number }, Input extends Record<string, unknown>>(opts: {
  table: string;
  columns: readonly (keyof Input & string)[];
  orderBy: string;
  /** Media column(s) whose ids are returned on delete, so the images can be removed too. */
  mediaColumns?: readonly string[];
}) {
  const { table, columns, orderBy, mediaColumns = [] } = opts;

  return {
    async list() {
      const { rows } = await query<Row>(`SELECT * FROM ${table} ORDER BY ${orderBy}`);
      return rows;
    },
    async get(id: number) {
      if (!Number.isInteger(id)) return null;
      const { rows } = await query<Row>(`SELECT * FROM ${table} WHERE id = $1`, [id]);
      return rows[0] ?? null;
    },
    async create(input: Input, q: Querier = query) {
      const { rows } = await q(
        `INSERT INTO ${table} (${columns.join(", ")})
         VALUES (${columns.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING id`,
        columns.map((c) => input[c]),
      );
      const id = rows[0].id as number;
      await logFromSession(`${TABLE_LABEL[table] ?? table} ekledi`, titleOf(input, id));
      return id;
    },
    async update(id: number, input: Input, q: Querier = query) {
      const set = columns.map((c, i) => `${c} = $${i + 1}`).join(", ");
      await q(`UPDATE ${table} SET ${set}, updated_at = now() WHERE id = $${columns.length + 1}`, [
        ...columns.map((c) => input[c]),
        id,
      ]);
      await logFromSession(`${TABLE_LABEL[table] ?? table} düzenledi`, titleOf(input, id));
    },
    async setActive(id: number, active: boolean) {
      const { rows } = await query<Record<string, unknown>>(`UPDATE ${table} SET is_active = $1, updated_at = now() WHERE id = $2 RETURNING *`, [active, id]);
      await logFromSession(`${TABLE_LABEL[table] ?? table} ${active ? "yayına aldı" : "yayından kaldırdı"}`, titleOf(rows[0], id));
    },
    /** Deletes the row and returns the media ids it referenced. */
    async remove(id: number): Promise<string[]> {
      const { rows } = await query<Record<string, string | null>>(`DELETE FROM ${table} WHERE id = $1 RETURNING *`, [id]);
      if (rows[0]) await logFromSession(`${TABLE_LABEL[table] ?? table} sildi`, titleOf(rows[0], id));
      return rows[0] ? mediaColumns.map((c) => rows[0][c]).filter((v): v is string => !!v) : [];
    },
  };
}
