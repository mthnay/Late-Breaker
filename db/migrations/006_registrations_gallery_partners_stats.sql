-- Online registration (paid by bank transfer), sponsorship packages, photo gallery, cookie-free page statistics.

/* ---------- Registration ---------- */

ALTER TABLE events ADD COLUMN IF NOT EXISTS reg_open     BOOLEAN NOT NULL DEFAULT FALSE;
-- NULL capacity = unlimited; NULL price = free.
ALTER TABLE events ADD COLUMN IF NOT EXISTS reg_capacity INTEGER CHECK (reg_capacity BETWEEN 1 AND 10000);
ALTER TABLE events ADD COLUMN IF NOT EXISTS reg_price    INTEGER CHECK (reg_price BETWEEN 0 AND 10000000);
ALTER TABLE events ADD COLUMN IF NOT EXISTS reg_deadline TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS registrations (
  id               SERIAL PRIMARY KEY,
  event_id         INTEGER     NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  -- Short code the participant writes in the bank transfer description.
  code             TEXT        NOT NULL UNIQUE,
  -- Secret for the participant's own status page.
  token            UUID        NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  status           TEXT        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'waitlist', 'cancelled')),
  name             TEXT        NOT NULL,
  email            TEXT        NOT NULL,
  phone            TEXT        NOT NULL,
  vehicle          TEXT        NOT NULL DEFAULT '',
  experience       TEXT        NOT NULL DEFAULT 'beginner' CHECK (experience IN ('beginner', 'intermediate', 'advanced', 'racer')),
  emergency_name   TEXT        NOT NULL DEFAULT '',
  emergency_phone  TEXT        NOT NULL DEFAULT '',
  notes            TEXT        NOT NULL DEFAULT '',
  locale           TEXT        NOT NULL DEFAULT 'tr' CHECK (locale IN ('tr', 'en')),
  -- Price at the moment of registration, in Turkish lira.
  amount           INTEGER,
  admin_note       TEXT        NOT NULL DEFAULT '',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  status_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS registrations_event_idx ON registrations (event_id, status);

/* ---------- Sponsorship packages ---------- */

CREATE TABLE IF NOT EXISTS sponsor_packages (
  id           SERIAL PRIMARY KEY,
  name_tr      TEXT        NOT NULL,
  name_en      TEXT        NOT NULL,
  price_tr     TEXT        NOT NULL DEFAULT '',
  price_en     TEXT        NOT NULL DEFAULT '',
  -- One benefit per line.
  benefits_tr  TEXT        NOT NULL DEFAULT '',
  benefits_en  TEXT        NOT NULL DEFAULT '',
  is_featured  BOOLEAN     NOT NULL DEFAULT FALSE,
  sort_order   INTEGER     NOT NULL DEFAULT 0,
  is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

/* ---------- Gallery ---------- */

CREATE TABLE IF NOT EXISTS albums (
  id              SERIAL PRIMARY KEY,
  slug            TEXT        NOT NULL UNIQUE,
  title_tr        TEXT        NOT NULL,
  title_en        TEXT        NOT NULL,
  description_tr  TEXT        NOT NULL DEFAULT '',
  description_en  TEXT        NOT NULL DEFAULT '',
  event_id        INTEGER     REFERENCES events (id) ON DELETE SET NULL,
  taken_on        DATE        NOT NULL DEFAULT CURRENT_DATE,
  -- Photographer / credit line shown under the album.
  credit          TEXT        NOT NULL DEFAULT '',
  is_active       BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS album_photos (
  id          SERIAL PRIMARY KEY,
  album_id    INTEGER     NOT NULL REFERENCES albums (id) ON DELETE CASCADE,
  media_id    UUID        NOT NULL REFERENCES media (id) ON DELETE CASCADE,
  -- Small copy for grids (made in the browser before upload).
  thumb_id    UUID        REFERENCES media (id) ON DELETE SET NULL,
  width       INTEGER     NOT NULL DEFAULT 0,
  height      INTEGER     NOT NULL DEFAULT 0,
  caption_tr  TEXT        NOT NULL DEFAULT '',
  caption_en  TEXT        NOT NULL DEFAULT '',
  is_cover    BOOLEAN     NOT NULL DEFAULT FALSE,
  sort_order  INTEGER     NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS album_photos_album_idx ON album_photos (album_id, sort_order, id);

/* ---------- Page statistics (daily totals only: no IPs, no cookies, no visitor ids) ---------- */

CREATE TABLE IF NOT EXISTS stats_pages (
  day      DATE    NOT NULL,
  path     TEXT    NOT NULL,
  views    INTEGER NOT NULL DEFAULT 0,
  -- Views that arrived from another site or directly (a rough "visits" figure).
  entries  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path)
);

CREATE TABLE IF NOT EXISTS stats_sources (
  day     DATE    NOT NULL,
  source  TEXT    NOT NULL,
  visits  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, source)
);

CREATE TABLE IF NOT EXISTS stats_devices (
  day     DATE    NOT NULL,
  device  TEXT    NOT NULL CHECK (device IN ('mobile', 'tablet', 'desktop')),
  views   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, device)
);
