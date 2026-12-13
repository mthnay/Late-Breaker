-- Admin tools: a record of what panel users change, and e-mails sent from the panel.

-- Who did what and when in the panel. Kept when the user is deleted (the name stays).
CREATE TABLE IF NOT EXISTS admin_activity (
  id          BIGSERIAL PRIMARY KEY,
  admin_id    INTEGER     REFERENCES admin_users (id) ON DELETE SET NULL,
  username    TEXT        NOT NULL,
  action      TEXT        NOT NULL,
  target      TEXT        NOT NULL DEFAULT '',
  detail      TEXT        NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_activity_created_idx ON admin_activity (created_at DESC);

-- E-mails written in the panel and sent to one audience (newsletter subscribers or members who allowed it).
CREATE TABLE IF NOT EXISTS email_campaigns (
  id           SERIAL PRIMARY KEY,
  audience     TEXT        NOT NULL CHECK (audience IN ('newsletter', 'race_alerts', 'partners', 'members')),
  subject_tr   TEXT        NOT NULL DEFAULT '',
  subject_en   TEXT        NOT NULL DEFAULT '',
  body_tr      TEXT        NOT NULL DEFAULT '',
  body_en      TEXT        NOT NULL DEFAULT '',
  status       TEXT        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sending', 'sent', 'cancelled')),
  created_by   TEXT        NOT NULL DEFAULT '',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at   TIMESTAMPTZ,
  finished_at  TIMESTAMPTZ
);

-- The list is frozen when sending starts; each address is sent once, and an interrupted send resumes.
CREATE TABLE IF NOT EXISTS email_campaign_recipients (
  id           BIGSERIAL PRIMARY KEY,
  campaign_id  INTEGER     NOT NULL REFERENCES email_campaigns (id) ON DELETE CASCADE,
  email        TEXT        NOT NULL,
  locale       TEXT        NOT NULL DEFAULT 'tr' CHECK (locale IN ('tr', 'en')),
  -- Personal unsubscribe / manage-permissions link put into this person's e-mail.
  opt_out_url  TEXT        NOT NULL,
  status       TEXT        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  error        TEXT        NOT NULL DEFAULT '',
  sent_at      TIMESTAMPTZ,
  UNIQUE (campaign_id, email)
);
CREATE INDEX IF NOT EXISTS email_campaign_recipients_pending_idx ON email_campaign_recipients (campaign_id) WHERE status = 'pending';
