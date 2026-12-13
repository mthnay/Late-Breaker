-- F1 circuit pages: the history comes from the live F1 data; editors add an introduction and the
-- "hot spots" (hard corners, overtaking places, where crashes often happen), one per line:
--   "Name | position round the lap in % (0-100) | text TR | text EN"
CREATE TABLE IF NOT EXISTS f1_circuit_notes (
  id          SERIAL PRIMARY KEY,
  circuit_id  TEXT        NOT NULL UNIQUE CHECK (circuit_id ~ '^[a-z0-9_-]{2,40}$'),
  intro_tr    TEXT        NOT NULL DEFAULT '',
  intro_en    TEXT        NOT NULL DEFAULT '',
  hotspots    TEXT        NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
