-- Site settings (contact info, social links, legal name...) editable from /admin/settings
CREATE TABLE IF NOT EXISTS site_settings (
  key         TEXT        PRIMARY KEY,
  value       TEXT        NOT NULL DEFAULT '',
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Uploaded images, stored in the database so they survive redeploys and are included in DB backups
CREATE TABLE IF NOT EXISTS media (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  mime        TEXT        NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
  size        INTEGER     NOT NULL,
  data        BYTEA       NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Portfolio / references
CREATE TABLE IF NOT EXISTS projects (
  id           SERIAL PRIMARY KEY,
  slug         TEXT        NOT NULL UNIQUE,
  client       TEXT        NOT NULL DEFAULT '',
  year         INTEGER,
  url          TEXT        NOT NULL DEFAULT '',
  tags         TEXT[]      NOT NULL DEFAULT '{}',
  image_id     UUID        REFERENCES media (id) ON DELETE SET NULL,
  is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
  is_featured  BOOLEAN     NOT NULL DEFAULT FALSE,
  sort_order   INTEGER     NOT NULL DEFAULT 0,
  title_tr     TEXT        NOT NULL,
  title_en     TEXT        NOT NULL,
  summary_tr   TEXT        NOT NULL,
  summary_en   TEXT        NOT NULL,
  body_tr      TEXT        NOT NULL DEFAULT '',
  body_en      TEXT        NOT NULL DEFAULT '',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS projects_active_order_idx ON projects (is_active, sort_order);
