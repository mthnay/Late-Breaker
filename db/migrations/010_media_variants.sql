-- Resized / re-encoded copies of uploaded images (WebP, AVIF), made on first request and kept.
-- Deleting the original deletes its copies.
CREATE TABLE IF NOT EXISTS media_variants (
  media_id   UUID        NOT NULL REFERENCES media (id) ON DELETE CASCADE,
  width      INTEGER     NOT NULL CHECK (width BETWEEN 16 AND 4000),
  format     TEXT        NOT NULL CHECK (format IN ('avif', 'webp', 'jpeg', 'png')),
  data       BYTEA       NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (media_id, width, format)
);
