-- Athletes we follow: real riders and drivers from Turkey and the world, shown on a separate
-- page that clearly says they are not part of our team. No photos (image rights), only text,
-- the source the info was checked against and the date it was checked.
CREATE TABLE IF NOT EXISTS athletes (
  id           SERIAL PRIMARY KEY,
  slug         TEXT        NOT NULL UNIQUE,
  name         TEXT        NOT NULL,
  nationality  TEXT        NOT NULL DEFAULT '' CHECK (nationality = '' OR nationality ~ '^[A-Z]{2}$'),
  discipline   TEXT        NOT NULL CHECK (discipline IN ('moto', 'auto')),
  series       TEXT        NOT NULL DEFAULT '',
  team_name    TEXT        NOT NULL DEFAULT '',
  number       INTEGER     CHECK (number IS NULL OR number BETWEEN 0 AND 999),
  note_tr      TEXT        NOT NULL DEFAULT '',
  note_en      TEXT        NOT NULL DEFAULT '',
  source_url   TEXT        NOT NULL DEFAULT '',
  checked_on   DATE,
  is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
  sort_order   INTEGER     NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
