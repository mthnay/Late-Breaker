-- Late Breaker: initial schema (PostgreSQL 13+)

CREATE TABLE IF NOT EXISTS services (
  id           SERIAL PRIMARY KEY,
  slug         TEXT        NOT NULL UNIQUE,
  icon         TEXT        NOT NULL DEFAULT 'web',
  sort_order   INTEGER     NOT NULL DEFAULT 0,
  is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
  title_tr     TEXT        NOT NULL,
  title_en     TEXT        NOT NULL,
  summary_tr   TEXT        NOT NULL,
  summary_en   TEXT        NOT NULL,
  features_tr  TEXT[]      NOT NULL DEFAULT '{}',
  features_en  TEXT[]      NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS contact_requests (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  name          TEXT        NOT NULL,
  email         TEXT        NOT NULL,
  company       TEXT,
  service_slug  TEXT        NOT NULL,
  budget        TEXT,
  message       TEXT        NOT NULL,
  locale        TEXT,
  ip            TEXT,
  status        TEXT        NOT NULL DEFAULT 'new'
                CHECK (status IN ('new', 'read', 'archived'))
);
CREATE INDEX IF NOT EXISTS contact_requests_status_created_idx
  ON contact_requests (status, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_users (
  id             SERIAL PRIMARY KEY,
  username       TEXT        NOT NULL UNIQUE,
  password_hash  TEXT        NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at  TIMESTAMPTZ
);
