-- F1 extras written in the panel:
-- gossip_items: the hidden "paddock whispers" corner. Rumours, clearly labelled as unconfirmed,
--   each with the source it came from.
-- videos: the video / reels corner. Only links to YouTube, Vimeo or Instagram posts, embedded with
--   their own players (nothing is uploaded or copied here).
CREATE TABLE IF NOT EXISTS gossip_items (
  id            SERIAL PRIMARY KEY,
  title_tr      TEXT        NOT NULL DEFAULT '',
  title_en      TEXT        NOT NULL DEFAULT '',
  body_tr       TEXT        NOT NULL DEFAULT '',
  body_en       TEXT        NOT NULL DEFAULT '',
  source_name   TEXT        NOT NULL DEFAULT '',
  source_url    TEXT        NOT NULL DEFAULT '',
  published_on  DATE        NOT NULL DEFAULT CURRENT_DATE,
  is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS videos (
  id            SERIAL PRIMARY KEY,
  url           TEXT        NOT NULL,
  title_tr      TEXT        NOT NULL DEFAULT '',
  title_en      TEXT        NOT NULL DEFAULT '',
  published_on  DATE        NOT NULL DEFAULT CURRENT_DATE,
  is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
