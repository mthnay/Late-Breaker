import "server-only";
import type { QueryResultRow } from "pg";
import { query } from "./db";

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
      return rows[0].id as number;
    },
    async update(id: number, input: Input, q: Querier = query) {
      const set = columns.map((c, i) => `${c} = $${i + 1}`).join(", ");
      await q(`UPDATE ${table} SET ${set}, updated_at = now() WHERE id = $${columns.length + 1}`, [
        ...columns.map((c) => input[c]),
        id,
      ]);
    },
    async setActive(id: number, active: boolean) {
      await query(`UPDATE ${table} SET is_active = $1, updated_at = now() WHERE id = $2`, [active, id]);
    },
    /** Deletes the row and returns the media ids it referenced. */
    async remove(id: number): Promise<string[]> {
      const returning = mediaColumns.length ? `RETURNING ${mediaColumns.join(", ")}` : "";
      const { rows } = await query<Record<string, string | null>>(`DELETE FROM ${table} WHERE id = $1 ${returning}`, [id]);
      return rows[0] ? mediaColumns.map((c) => rows[0][c]).filter((v): v is string => !!v) : [];
    },
  };
}
