-- One sign-in for everyone: site accounts (members) have a role, "user" or "admin".
-- Only admins may open the panel. The panel's separate accounts (admin_users, with the
-- "editor" role and its own /admin/login) are removed, so there is no other way in.

ALTER TABLE members
  ADD COLUMN IF NOT EXISTS role            TEXT        NOT NULL DEFAULT 'user',
  -- Two-step sign-in (TOTP), as the old panel accounts had: the secret is sealed with SESSION_SECRET.
  ADD COLUMN IF NOT EXISTS totp_secret     TEXT,
  ADD COLUMN IF NOT EXISTS totp_enabled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS totp_last_step  BIGINT      NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS recovery_codes  TEXT[]      NOT NULL DEFAULT '{}';

DO $$ BEGIN
  ALTER TABLE members ADD CONSTRAINT members_role_check CHECK (role IN ('user', 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS members_admins_idx ON members (id) WHERE role = 'admin';

-- The activity log now points at the member who acted (the name is kept if they are deleted).
ALTER TABLE admin_activity DROP CONSTRAINT IF EXISTS admin_activity_admin_id_fkey;
UPDATE admin_activity SET admin_id = NULL WHERE admin_id IS NOT NULL; -- old ids pointed at admin_users
DO $$ BEGIN
  ALTER TABLE admin_activity ADD CONSTRAINT admin_activity_member_fkey FOREIGN KEY (admin_id) REFERENCES members (id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DROP TABLE IF EXISTS admin_users;
