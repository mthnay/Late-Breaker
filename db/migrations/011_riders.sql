-- Riders page ("Sporcular"): every current MotoGP and Moto2 rider comes from the live MotoGP data;
-- a row here with motogp_id set only adds what the API does not give us (a photo the admin uploaded,
-- its credit, a written bio) or hides the rider. Rows without motogp_id are riders added by hand,
-- with their wins and season summary typed in as lines.
CREATE TABLE IF NOT EXISTS riders (
  id           SERIAL PRIMARY KEY,
  slug         TEXT        NOT NULL UNIQUE,
  motogp_id    INTEGER     UNIQUE,
  name         TEXT        NOT NULL,
  nationality  TEXT        NOT NULL DEFAULT '' CHECK (nationality = '' OR nationality ~ '^[A-Z]{2}$'),
  series       TEXT        NOT NULL DEFAULT '',
  team_name    TEXT        NOT NULL DEFAULT '',
  number       INTEGER     CHECK (number IS NULL OR number BETWEEN 0 AND 999),
  birth_date   DATE,
  birth_place  TEXT        NOT NULL DEFAULT '',
  photo_id     UUID        REFERENCES media(id) ON DELETE SET NULL,
  photo_credit TEXT        NOT NULL DEFAULT '',
  bio_tr       TEXT        NOT NULL DEFAULT '',
  bio_en       TEXT        NOT NULL DEFAULT '',
  -- One win per line: "YEAR | Circuit | Series | Race name"
  wins         TEXT        NOT NULL DEFAULT '',
  -- One season per line: "YEAR | Series | wins | podiums | championship position"
  seasons      TEXT        NOT NULL DEFAULT '',
  is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
  sort_order   INTEGER     NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
