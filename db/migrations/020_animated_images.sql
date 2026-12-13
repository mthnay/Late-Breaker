-- Animated uploads (GIF, animated WebP / PNG), e.g. moving pictures on the F1 driver cards.
-- Their resized copies stay animated: animated WebP, or GIF for browsers that do not take WebP.
ALTER TABLE media_variants DROP CONSTRAINT IF EXISTS media_variants_format_check;
ALTER TABLE media_variants ADD CONSTRAINT media_variants_format_check CHECK (format IN ('avif', 'webp', 'jpeg', 'png', 'gif'));
