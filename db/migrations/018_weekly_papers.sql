-- The weekly newspaper corner: one issue a week, written in the panel. Each issue has a headline,
-- a short lead, a list of stories (one per line, "Title | text") and an optional illustration
-- (the paper-seller kid) that the site animates.
CREATE TABLE IF NOT EXISTS weekly_papers (
  id            SERIAL PRIMARY KEY,
  week_of       DATE        NOT NULL,
  title_tr      TEXT        NOT NULL DEFAULT '',
  title_en      TEXT        NOT NULL DEFAULT '',
  lead_tr       TEXT        NOT NULL DEFAULT '',
  lead_en       TEXT        NOT NULL DEFAULT '',
  items_tr      TEXT        NOT NULL DEFAULT '',
  items_en      TEXT        NOT NULL DEFAULT '',
  image_id      UUID        REFERENCES media(id) ON DELETE SET NULL,
  is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS weekly_papers_week_idx ON weekly_papers (week_of DESC);
