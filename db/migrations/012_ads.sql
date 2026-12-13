-- Ads sold directly by the team: one image banner per placement at a time, shown with an "Advertisement" label.
-- No ad network, no cookies: only daily view/click totals per ad are counted.
CREATE TABLE IF NOT EXISTS ads (
  id              SERIAL PRIMARY KEY,
  name            TEXT        NOT NULL,
  placement       TEXT        NOT NULL CHECK (placement IN ('home', 'article', 'news_list', 'world')),
  image_id        UUID        REFERENCES media(id) ON DELETE SET NULL,
  image_mobile_id UUID        REFERENCES media(id) ON DELETE SET NULL,
  url             TEXT        NOT NULL,
  alt_tr          TEXT        NOT NULL DEFAULT '',
  alt_en          TEXT        NOT NULL DEFAULT '',
  lang            TEXT        NOT NULL DEFAULT 'all' CHECK (lang IN ('all', 'tr', 'en')),
  starts_on       DATE,
  ends_on         DATE,
  weight          INTEGER     NOT NULL DEFAULT 1 CHECK (weight BETWEEN 1 AND 10),
  is_active       BOOLEAN     NOT NULL DEFAULT TRUE,
  sort_order      INTEGER     NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ad_stats (
  ad_id   INTEGER NOT NULL REFERENCES ads(id) ON DELETE CASCADE,
  day     DATE    NOT NULL,
  views   INTEGER NOT NULL DEFAULT 0,
  clicks  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ad_id, day)
);
