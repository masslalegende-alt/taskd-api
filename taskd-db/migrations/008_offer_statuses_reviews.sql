-- 008 : statuts de tâches du contrat et avis entre utilisateurs.
-- Les migrations 001 à 007 restent inchangées car elles sont déjà appliquées.

-- Le contrat prévoit ces huit statuts ; la migration 004 n'en autorisait que quatre.
ALTER TABLE offer.tasks
  DROP CONSTRAINT IF EXISTS tasks_status_valid;
ALTER TABLE offer.tasks
  ADD CONSTRAINT tasks_status_valid
  CHECK (status IN ('draft', 'published', 'assigned', 'in_progress',
                    'delivered', 'completed', 'cancelled', 'disputed'));

-- Un avis peut aller dans les deux sens : délégueur → collaborateur pour le
-- profil public du collaborateur, et collaborateur → délégueur pour le détail
-- d'une tâche ouverte. subject_role garde cette information sans exposer de
-- données privées.
CREATE TABLE offer.reviews (
  id            uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id       uuid          NOT NULL REFERENCES offer.tasks(id) ON DELETE CASCADE,
  author_id     uuid          NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
  subject_id    uuid          NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
  subject_role  varchar(20)   NOT NULL,
  rating        smallint      NOT NULL,
  comment       varchar(1000),
  created_at    timestamptz   NOT NULL DEFAULT now(),
  updated_at    timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT reviews_subject_role_valid CHECK (subject_role IN ('delegator', 'collaborator')),
  CONSTRAINT reviews_rating_range CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT reviews_comment_len CHECK (comment IS NULL OR char_length(comment) >= 3),
  CONSTRAINT reviews_author_subject_diff CHECK (author_id <> subject_id),
  CONSTRAINT reviews_task_author_subject_uq UNIQUE (task_id, author_id, subject_role)
);
CREATE INDEX reviews_subject_idx ON offer.reviews (subject_id, subject_role, created_at DESC);
CREATE INDEX reviews_task_subject_idx ON offer.reviews (task_id, subject_role);
CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON offer.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
