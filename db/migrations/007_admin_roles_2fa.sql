-- Several panel users with roles, and optional two-step sign-in (TOTP).
ALTER TABLE admin_users
  ADD COLUMN IF NOT EXISTS role            TEXT        NOT NULL DEFAULT 'admin',
  -- Bumped on password / 2FA changes: signs out every other session of the user.
  ADD COLUMN IF NOT EXISTS session_version INTEGER     NOT NULL DEFAULT 1,
  -- AES-GCM encrypted base32 secret; set while 2FA is being set up, kept once enabled.
  ADD COLUMN IF NOT EXISTS totp_secret     TEXT,
  ADD COLUMN IF NOT EXISTS totp_enabled_at TIMESTAMPTZ,
  -- Last accepted 30-second step, so a code cannot be used twice.
  ADD COLUMN IF NOT EXISTS totp_last_step  BIGINT      NOT NULL DEFAULT 0,
  -- SHA-256 hashes of unused one-time recovery codes.
  ADD COLUMN IF NOT EXISTS recovery_codes  TEXT[]      NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;

DO $$ BEGIN
  ALTER TABLE admin_users ADD CONSTRAINT admin_users_role_check CHECK (role IN ('admin', 'editor'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
