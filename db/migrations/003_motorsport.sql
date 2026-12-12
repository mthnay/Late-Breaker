-- Late Breaker becomes a motorsport site: team, events & results, academy, news.

-- Programs (academy, track days, experiences) reuse the services table, plus a price label.
ALTER TABLE services ADD COLUMN IF NOT EXISTS price_tr TEXT NOT NULL DEFAULT '';
ALTER TABLE services ADD COLUMN IF NOT EXISTS price_en TEXT NOT NULL DEFAULT '';

-- Remove the old web-agency default services, but only rows that were never edited.
DELETE FROM services
 WHERE (slug, title_tr) IN (
   ('web-development', 'Web Tasarım & Geliştirme'),
   ('e-commerce', 'E-Ticaret Çözümleri'),
   ('api-development', 'API & Backend Geliştirme'),
   ('cloud-hosting', 'Bulut & Hosting'),
   ('seo-performance', 'SEO & Performans'),
   ('maintenance', 'Bakım & Destek')
 );

-- Projects become news posts (existing rows, texts and images are kept).
ALTER TABLE projects RENAME TO posts;
ALTER INDEX IF EXISTS projects_active_order_idx RENAME TO posts_active_order_idx;
ALTER TABLE posts RENAME COLUMN summary_tr TO excerpt_tr;
ALTER TABLE posts RENAME COLUMN summary_en TO excerpt_en;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'general'
  CHECK (category IN ('race', 'team', 'academy', 'general'));
ALTER TABLE posts ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE posts DROP COLUMN IF EXISTS client;
ALTER TABLE posts DROP COLUMN IF EXISTS year;
ALTER TABLE posts DROP COLUMN IF EXISTS url;
ALTER TABLE posts DROP COLUMN IF EXISTS tags;
ALTER TABLE posts DROP COLUMN IF EXISTS sort_order;
CREATE INDEX IF NOT EXISTS posts_published_idx ON posts (is_active, published_at DESC);

-- Riders and drivers
CREATE TABLE IF NOT EXISTS drivers (
  id           SERIAL PRIMARY KEY,
  slug         TEXT        NOT NULL UNIQUE,
  first_name   TEXT        NOT NULL,
  last_name    TEXT        NOT NULL,
  number       INTEGER     CHECK (number BETWEEN 0 AND 999),
  nationality  TEXT        NOT NULL DEFAULT 'TR' CHECK (nationality ~ '^[A-Z]{2}$'),
  discipline   TEXT        NOT NULL DEFAULT 'moto' CHECK (discipline IN ('moto', 'auto')),
  role_tr      TEXT        NOT NULL DEFAULT '',
  role_en      TEXT        NOT NULL DEFAULT '',
  vehicle      TEXT        NOT NULL DEFAULT '',
  bio_tr       TEXT        NOT NULL DEFAULT '',
  bio_en       TEXT        NOT NULL DEFAULT '',
  instagram    TEXT        NOT NULL DEFAULT '',
  image_id     UUID        REFERENCES media (id) ON DELETE SET NULL,
  is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
  sort_order   INTEGER     NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Races, track days, trainings
CREATE TABLE IF NOT EXISTS events (
  id                SERIAL PRIMARY KEY,
  slug              TEXT        NOT NULL UNIQUE,
  kind              TEXT        NOT NULL DEFAULT 'race' CHECK (kind IN ('race', 'trackday', 'training', 'other')),
  discipline        TEXT        NOT NULL DEFAULT 'moto' CHECK (discipline IN ('moto', 'auto', 'both')),
  starts_at         TIMESTAMPTZ NOT NULL,
  ends_at           TIMESTAMPTZ,
  venue             TEXT        NOT NULL DEFAULT '',
  city              TEXT        NOT NULL DEFAULT '',
  country           TEXT        NOT NULL DEFAULT 'TR' CHECK (country ~ '^[A-Z]{2}$'),
  title_tr          TEXT        NOT NULL,
  title_en          TEXT        NOT NULL,
  summary_tr        TEXT        NOT NULL DEFAULT '',
  summary_en        TEXT        NOT NULL DEFAULT '',
  body_tr           TEXT        NOT NULL DEFAULT '',
  body_en           TEXT        NOT NULL DEFAULT '',
  registration_url  TEXT        NOT NULL DEFAULT '',
  image_id          UUID        REFERENCES media (id) ON DELETE SET NULL,
  is_active         BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS events_active_start_idx ON events (is_active, starts_at);

-- Race results. driver_id links our own riders/drivers; driver_name covers everyone else.
CREATE TABLE IF NOT EXISTS results (
  id           SERIAL PRIMARY KEY,
  event_id     INTEGER     NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  driver_id    INTEGER     REFERENCES drivers (id) ON DELETE SET NULL,
  driver_name  TEXT        NOT NULL DEFAULT '',
  team_name    TEXT        NOT NULL DEFAULT '',
  class        TEXT        NOT NULL DEFAULT '',
  position     INTEGER     CHECK (position > 0),
  status       TEXT        NOT NULL DEFAULT 'finished' CHECK (status IN ('finished', 'dnf', 'dns', 'dsq')),
  time_text    TEXT        NOT NULL DEFAULT '',
  points       NUMERIC(6,2) NOT NULL DEFAULT 0,
  sort_order   INTEGER     NOT NULL DEFAULT 0,
  CHECK (driver_id IS NOT NULL OR driver_name <> '')
);
CREATE INDEX IF NOT EXISTS results_event_idx ON results (event_id, sort_order);
CREATE INDEX IF NOT EXISTS results_driver_idx ON results (driver_id);

-- Sponsors and partners
CREATE TABLE IF NOT EXISTS sponsors (
  id          SERIAL PRIMARY KEY,
  name        TEXT        NOT NULL,
  url         TEXT        NOT NULL DEFAULT '',
  tier        TEXT        NOT NULL DEFAULT 'partner' CHECK (tier IN ('title', 'gold', 'partner')),
  logo_id     UUID        REFERENCES media (id) ON DELETE SET NULL,
  is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
  sort_order  INTEGER     NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Contact form: phone number, and free-text vehicle / experience info instead of a budget.
ALTER TABLE contact_requests ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE contact_requests RENAME COLUMN budget TO details;
