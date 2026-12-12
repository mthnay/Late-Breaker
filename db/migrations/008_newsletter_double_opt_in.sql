-- Double opt-in: a sign-up counts only after the link in the confirmation e-mail is clicked.
ALTER TABLE newsletter_subscribers
  ADD COLUMN IF NOT EXISTS confirm_token   UUID        NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS confirm_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS confirmed_at    TIMESTAMPTZ;

-- Addresses collected before this change signed up with explicit consent; they stay on the list.
UPDATE newsletter_subscribers SET confirmed_at = created_at WHERE confirmed_at IS NULL AND confirm_sent_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS newsletter_confirm_token_idx ON newsletter_subscribers (confirm_token);
CREATE INDEX IF NOT EXISTS newsletter_pending_idx ON newsletter_subscribers (confirm_sent_at) WHERE confirmed_at IS NULL;
