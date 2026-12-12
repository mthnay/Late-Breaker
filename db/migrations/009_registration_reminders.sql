-- Automatic registration e-mails: payment reminder before the transfer is due, and a reminder the day before the event.
-- Each column records when that reminder was sent, so it goes out once (cleared when the status changes).
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS payment_reminded_at TIMESTAMPTZ;
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS event_reminded_at   TIMESTAMPTZ;

-- Registrations that started before this migration must not all get reminders at once.
UPDATE registrations SET payment_reminded_at = now() WHERE status = 'pending' AND payment_reminded_at IS NULL;
UPDATE registrations SET event_reminded_at = now()
 WHERE status = 'paid' AND event_reminded_at IS NULL
   AND event_id IN (SELECT id FROM events WHERE starts_at < now() + interval '26 hours');

CREATE INDEX IF NOT EXISTS registrations_waitlist_idx ON registrations (event_id, created_at) WHERE status = 'waitlist';
