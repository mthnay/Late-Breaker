const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeZone: "Europe/Istanbul" });

/** Event choices for the album form: "Title (date)". */
export const eventOptions = (rows: { id: number; title: string; starts_at: Date }[]) =>
  rows.map((e) => [String(e.id), `${e.title} (${fmt.format(new Date(e.starts_at))})`] as const);
