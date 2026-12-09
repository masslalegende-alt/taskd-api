-- 009 : limite de taille des pièces jointes portée à 50 Mo.
-- La migration 004 reste inchangée car elle est déjà appliquée.

ALTER TABLE offer.files
  DROP CONSTRAINT IF EXISTS files_size_range;
ALTER TABLE offer.files
  ADD CONSTRAINT files_size_range
  CHECK (size_bytes > 0 AND size_bytes <= 52428800);
