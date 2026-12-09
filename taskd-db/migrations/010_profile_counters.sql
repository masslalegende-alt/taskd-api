-- 010 : sources des compteurs du profil public et date de clôture des tâches.
-- Les migrations 001 à 009 restent inchangées car elles sont déjà appliquées.

-- Le statut seul ne dit pas quand la clôture a eu lieu ; cette date servira à
-- compter les tâches terminées sans déduire une date de created_at ou updated_at.
ALTER TABLE offer.tasks
  ADD COLUMN completed_at timestamptz;

-- Une session de travail appartient à une candidature acceptée : la clé
-- étrangère garantit qu'on ne comptabilise pas d'heures pour un simple visiteur.
CREATE TABLE offer.work_sessions (
  id              uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id         uuid          NOT NULL REFERENCES offer.tasks(id) ON DELETE CASCADE,
  application_id  uuid          NOT NULL REFERENCES offer.applications(id) ON DELETE CASCADE,
  collaborator_id uuid          NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
  duration_minutes integer      NOT NULL,
  created_at      timestamptz   NOT NULL DEFAULT now(),
  updated_at      timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT work_sessions_duration_positive CHECK (duration_minutes > 0),
  CONSTRAINT work_sessions_task_application_uq UNIQUE (task_id, application_id)
);
CREATE INDEX work_sessions_collaborator_idx ON offer.work_sessions (collaborator_id);
CREATE TRIGGER trg_work_sessions_updated_at
  BEFORE UPDATE ON offer.work_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Les recommandations ne sont pas des avis : un avis porte une note, une
-- recommandation est seulement une mention faite par un autre utilisateur.
CREATE TABLE offer.recommendations (
  id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id     uuid          NOT NULL REFERENCES offer.tasks(id) ON DELETE CASCADE,
  author_id   uuid          NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
  subject_id  uuid          NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
  created_at  timestamptz   NOT NULL DEFAULT now(),
  updated_at  timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT recommendations_author_subject_diff CHECK (author_id <> subject_id),
  CONSTRAINT recommendations_task_author_subject_uq UNIQUE (task_id, author_id, subject_id)
);
CREATE INDEX recommendations_subject_idx ON offer.recommendations (subject_id, created_at DESC);
CREATE TRIGGER trg_recommendations_updated_at
  BEFORE UPDATE ON offer.recommendations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
