-- Site members: visitors with an account (not the admin panel's users, which live in admin_users).
-- Passwords use the same scrypt format as admin_users. Nothing here is shared with third parties.

CREATE TABLE IF NOT EXISTS members (
  id                SERIAL PRIMARY KEY,
  email             TEXT        NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash     TEXT        NOT NULL,
  display_name      TEXT        NOT NULL DEFAULT '' CHECK (length(display_name) <= 60),
  favorite_team     TEXT        NOT NULL DEFAULT '' CHECK (length(favorite_team) <= 40),
  favorite_driver   TEXT        NOT NULL DEFAULT '' CHECK (length(favorite_driver) <= 60),
  locale            TEXT        NOT NULL DEFAULT 'tr' CHECK (locale IN ('tr', 'en')),
  -- The address is proven to be theirs (link in the verification e-mail).
  email_verified_at TIMESTAMPTZ,
  -- A new address waiting for its own verification link; the old one stays until then.
  pending_email     TEXT        CHECK (pending_email = lower(pending_email)),
  -- Raised on password change / sign-out everywhere: older session cookies stop working.
  session_version   INTEGER     NOT NULL DEFAULT 1,
  -- Marketing permissions (each one separate and optional; changes are logged in member_consents).
  mkt_newsletter    BOOLEAN     NOT NULL DEFAULT false,
  mkt_race_alerts   BOOLEAN     NOT NULL DEFAULT false,
  mkt_partners      BOOLEAN     NOT NULL DEFAULT false,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at     TIMESTAMPTZ
);

-- One-time links sent by e-mail. Only a hash of the token is stored.
CREATE TABLE IF NOT EXISTS member_tokens (
  id          SERIAL PRIMARY KEY,
  member_id   INTEGER     NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  purpose     TEXT        NOT NULL CHECK (purpose IN ('verify', 'reset', 'email')),
  token_hash  TEXT        NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS member_tokens_member_idx ON member_tokens (member_id, purpose);

-- Record of every consent given or withdrawn (when, what, from which screen): proof for KVKK / ETK.
CREATE TABLE IF NOT EXISTS member_consents (
  id          SERIAL PRIMARY KEY,
  member_id   INTEGER     NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  kind        TEXT        NOT NULL CHECK (kind IN ('terms', 'newsletter', 'race_alerts', 'partners')),
  granted     BOOLEAN     NOT NULL,
  source      TEXT        NOT NULL CHECK (source IN ('signup', 'settings', 'unsubscribe', 'admin')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS member_consents_member_idx ON member_consents (member_id, created_at DESC);

-- Members-only bulletin: issues written in /admin/bulletins, read in the member area.
CREATE TABLE IF NOT EXISTS member_bulletins (
  id            SERIAL PRIMARY KEY,
  slug          TEXT        NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_tr      TEXT        NOT NULL DEFAULT '',
  title_en      TEXT        NOT NULL DEFAULT '',
  summary_tr    TEXT        NOT NULL DEFAULT '',
  summary_en    TEXT        NOT NULL DEFAULT '',
  body_tr       TEXT        NOT NULL DEFAULT '',
  body_en       TEXT        NOT NULL DEFAULT '',
  published_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active     BOOLEAN     NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS member_bulletins_published_idx ON member_bulletins (published_at DESC) WHERE is_active;
