-- F1 driver pages: the facts and statistics come from the live F1 data (Jolpica); a row here only adds
-- what the data does not have, written by the editors: a photo they may use (with its credit), a bio,
-- a "biggest achievement" line, an important news link, a press conference link, a video and the
-- driver's earlier series (one per line: "YEAR | Series | Team | Result").
CREATE TABLE IF NOT EXISTS f1_driver_notes (
  id              SERIAL PRIMARY KEY,
  driver_id       TEXT        NOT NULL UNIQUE CHECK (driver_id ~ '^[a-z0-9_]{2,40}$'),
  photo_id        UUID        REFERENCES media(id) ON DELETE SET NULL,
  photo_credit    TEXT        NOT NULL DEFAULT '',
  bio_tr          TEXT        NOT NULL DEFAULT '',
  bio_en          TEXT        NOT NULL DEFAULT '',
  highlight_tr    TEXT        NOT NULL DEFAULT '',
  highlight_en    TEXT        NOT NULL DEFAULT '',
  news_title_tr   TEXT        NOT NULL DEFAULT '',
  news_title_en   TEXT        NOT NULL DEFAULT '',
  news_url        TEXT        NOT NULL DEFAULT '',
  press_title_tr  TEXT        NOT NULL DEFAULT '',
  press_title_en  TEXT        NOT NULL DEFAULT '',
  press_url       TEXT        NOT NULL DEFAULT '',
  press_date      DATE,
  video_url       TEXT        NOT NULL DEFAULT '',
  junior_series   TEXT        NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
