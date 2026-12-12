-- Race-weekend details: session timetable, track facts, broadcast info; news videos; newsletter.

-- Track facts and where to watch, shown on the event page.
ALTER TABLE events ADD COLUMN IF NOT EXISTS track_length_m INTEGER CHECK (track_length_m BETWEEN 100 AND 100000);
ALTER TABLE events ADD COLUMN IF NOT EXISTS track_turns    INTEGER CHECK (track_turns BETWEEN 1 AND 200);
ALTER TABLE events ADD COLUMN IF NOT EXISTS laps           INTEGER CHECK (laps BETWEEN 1 AND 2000);
ALTER TABLE events ADD COLUMN IF NOT EXISTS broadcast_tr   TEXT NOT NULL DEFAULT '';
ALTER TABLE events ADD COLUMN IF NOT EXISTS broadcast_en   TEXT NOT NULL DEFAULT '';
ALTER TABLE events ADD COLUMN IF NOT EXISTS stream_url     TEXT NOT NULL DEFAULT '';

-- Weekend timetable: practice, qualifying, sprint, race…
CREATE TABLE IF NOT EXISTS event_sessions (
  id          SERIAL PRIMARY KEY,
  event_id    INTEGER     NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  kind        TEXT        NOT NULL DEFAULT 'practice'
              CHECK (kind IN ('practice', 'qualifying', 'sprint', 'warmup', 'race', 'other')),
  label_tr    TEXT        NOT NULL DEFAULT '',
  label_en    TEXT        NOT NULL DEFAULT '',
  starts_at   TIMESTAMPTZ NOT NULL,
  ends_at     TIMESTAMPTZ,
  sort_order  INTEGER     NOT NULL DEFAULT 0,
  CHECK (ends_at IS NULL OR ends_at >= starts_at)
);
CREATE INDEX IF NOT EXISTS event_sessions_event_idx ON event_sessions (event_id, starts_at);

-- Optional YouTube / Vimeo video on a news post.
ALTER TABLE posts ADD COLUMN IF NOT EXISTS video_url TEXT NOT NULL DEFAULT '';

-- Newsletter sign-ups. The token builds a personal unsubscribe link.
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id          SERIAL PRIMARY KEY,
  email       TEXT        NOT NULL UNIQUE CHECK (email = lower(email)),
  locale      TEXT        NOT NULL DEFAULT 'tr' CHECK (locale IN ('tr', 'en')),
  token       UUID        NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
