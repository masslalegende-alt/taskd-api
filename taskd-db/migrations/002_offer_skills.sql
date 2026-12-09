-- 002 : référentiel des compétences (schéma offer)
-- Créé en premier car identity.cv_skills y fait référence.

CREATE TABLE offer.skills (
  id          uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  name        varchar(80)  NOT NULL,
  is_active   boolean      NOT NULL DEFAULT true,
  created_at  timestamptz  NOT NULL DEFAULT now(),
  updated_at  timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT skills_name_not_blank CHECK (char_length(btrim(name)) >= 1)
);

-- Nom unique sans tenir compte de la casse : "React" et "react" sont le même tag.
CREATE UNIQUE INDEX skills_name_lower_uq ON offer.skills (lower(name));

CREATE TRIGGER trg_skills_updated_at
  BEFORE UPDATE ON offer.skills
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
