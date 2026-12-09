-- 004 : schéma offer, partie offres / tâches / fichiers / candidatures

-- ───────────── offers ─────────────
CREATE TABLE offer.offers (
  id            uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  delegator_id  uuid          NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,  -- clé étrangère entre schémas
  name          varchar(120)  NOT NULL,
  description   text,
  status        varchar(20)   NOT NULL DEFAULT 'draft',
  currency      char(3)       NOT NULL DEFAULT 'XOF',
  budget_min    integer       NOT NULL,
  budget_max    integer       NOT NULL,
  published_at  timestamptz,
  created_at    timestamptz   NOT NULL DEFAULT now(),
  updated_at    timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT offers_name_len        CHECK (char_length(name) >= 5),
  CONSTRAINT offers_status_valid    CHECK (status IN ('draft', 'published')),
  CONSTRAINT offers_currency_format CHECK (currency ~ '^[A-Z]{3}$'),
  CONSTRAINT offers_budget_positive CHECK (budget_min > 0 AND budget_max > 0),
  CONSTRAINT offers_budget_order    CHECK (budget_min < budget_max),
  CONSTRAINT offers_published_has_date CHECK (status = 'draft' OR published_at IS NOT NULL)
);
CREATE INDEX offers_delegator_created_idx ON offer.offers (delegator_id, created_at DESC);
CREATE TRIGGER trg_offers_updated_at
  BEFORE UPDATE ON offer.offers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── tasks ─────────────
-- Un brouillon peut être incomplet (l'assistant enregistre à chaque étape) ;
-- niveau et budget deviennent obligatoires dès que la tâche n'est plus un brouillon.
CREATE TABLE offer.tasks (
  id              uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id        uuid          NOT NULL REFERENCES offer.offers(id) ON DELETE CASCADE,
  name            varchar(120)  NOT NULL,
  description     text          NOT NULL,
  deadline        timestamptz   NOT NULL,        -- « au moins demain » est vérifié par le service
  status          varchar(20)   NOT NULL DEFAULT 'draft',
  required_level  varchar(20),
  budget_min      integer,
  budget_max      integer,
  places_count    smallint      NOT NULL DEFAULT 1,
  published_at    timestamptz,
  created_at      timestamptz   NOT NULL DEFAULT now(),
  updated_at      timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT tasks_name_len        CHECK (char_length(name) >= 5),
  CONSTRAINT tasks_description_len CHECK (char_length(description) BETWEEN 30 AND 5000),
  CONSTRAINT tasks_status_valid    CHECK (status IN ('draft', 'published', 'assigned', 'cancelled')),
  CONSTRAINT tasks_level_valid     CHECK (required_level IS NULL OR required_level IN ('beginner', 'intermediate', 'advanced', 'expert')),
  CONSTRAINT tasks_budget_pair     CHECK ((budget_min IS NULL) = (budget_max IS NULL)),
  CONSTRAINT tasks_budget_positive CHECK (budget_min IS NULL OR (budget_min > 0 AND budget_max > 0)),
  CONSTRAINT tasks_budget_order    CHECK (budget_min IS NULL OR budget_min < budget_max),
  CONSTRAINT tasks_places_positive CHECK (places_count >= 1),
  CONSTRAINT tasks_complete_unless_draft CHECK (
    status = 'draft' OR (required_level IS NOT NULL AND budget_min IS NOT NULL AND budget_max IS NOT NULL)
  ),
  CONSTRAINT tasks_published_has_date CHECK (status = 'draft' OR published_at IS NOT NULL)
);
-- Nom unique dans l'offre, sans tenir compte de la casse.
CREATE UNIQUE INDEX tasks_offer_name_uq ON offer.tasks (offer_id, lower(name));
CREATE INDEX tasks_status_deadline_idx ON offer.tasks (status, deadline);
CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON offer.tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── task_skills ─────────────
CREATE TABLE offer.task_skills (
  task_id     uuid         NOT NULL REFERENCES offer.tasks(id) ON DELETE CASCADE,
  skill_id    uuid         NOT NULL REFERENCES offer.skills(id) ON DELETE RESTRICT,
  created_at  timestamptz  NOT NULL DEFAULT now(),
  updated_at  timestamptz  NOT NULL DEFAULT now(),
  PRIMARY KEY (task_id, skill_id)
);
CREATE INDEX task_skills_skill_idx ON offer.task_skills (skill_id);
CREATE TRIGGER trg_task_skills_updated_at
  BEFORE UPDATE ON offer.task_skills
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── files ─────────────
CREATE TABLE offer.files (
  id            uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id       uuid          NOT NULL REFERENCES offer.tasks(id) ON DELETE CASCADE,
  uploaded_by   uuid          NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
  name          varchar(255)  NOT NULL,
  mime_type     varchar(100)  NOT NULL,
  size_bytes    bigint        NOT NULL,
  storage_path  varchar(500)  NOT NULL,           -- le fichier lui-même est hors base
  created_at    timestamptz   NOT NULL DEFAULT now(),
  updated_at    timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT files_storage_path_uq UNIQUE (storage_path),
  CONSTRAINT files_size_range CHECK (size_bytes > 0 AND size_bytes <= 31457280),   -- 30 Mo (à confirmer)
  CONSTRAINT files_mime_allowed CHECK (mime_type IN (
    'image/jpeg',
    'image/png',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ))
);
CREATE INDEX files_task_idx ON offer.files (task_id);
CREATE TRIGGER trg_files_updated_at
  BEFORE UPDATE ON offer.files
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── applications ─────────────
CREATE TABLE offer.applications (
  id                         uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id                    uuid          NOT NULL REFERENCES offer.tasks(id) ON DELETE CASCADE,
  collaborator_id            uuid          NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
  status                     varchar(20)   NOT NULL,
  motivation_message         varchar(1000),
  applied_at                 timestamptz   NOT NULL DEFAULT now(),
  decided_at                 timestamptz,         -- décision du délégueur
  rejection_reason           varchar(500),
  agreed_amount              integer,
  respond_before             timestamptz,         -- délai de 48 h après la sélection
  collaborator_responded_at  timestamptz,
  withdrawn_at               timestamptz,
  created_at                 timestamptz   NOT NULL DEFAULT now(),
  updated_at                 timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT applications_task_collab_uq UNIQUE (task_id, collaborator_id),   -- une candidature par tâche
  CONSTRAINT applications_status_valid CHECK (status IN (
    'pending_quiz', 'submitted', 'selected', 'accepted', 'rejected', 'declined', 'withdrawn', 'expired'
  )),
  CONSTRAINT applications_amount_positive CHECK (agreed_amount IS NULL OR agreed_amount > 0),
  CONSTRAINT applications_selected_has_amount CHECK (
    status NOT IN ('selected', 'accepted') OR agreed_amount IS NOT NULL
  )
);
CREATE INDEX applications_collaborator_idx ON offer.applications (collaborator_id);
CREATE INDEX applications_task_status_idx  ON offer.applications (task_id, status);
CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON offer.applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── garde-fous de quantité (dernier filet de sécurité, le service vérifie aussi) ─────────────
-- On verrouille la ligne parent (FOR UPDATE) pour que deux insertions simultanées
-- ne puissent pas dépasser la limite toutes les deux.

CREATE FUNCTION offer.enforce_offer_tasks_limit() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM offer.offers WHERE id = NEW.offer_id FOR UPDATE;
  IF (SELECT count(*) FROM offer.tasks WHERE offer_id = NEW.offer_id) >= 10 THEN
    RAISE EXCEPTION 'OFFER_TASKS_LIMIT' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_tasks_limit
  BEFORE INSERT ON offer.tasks
  FOR EACH ROW EXECUTE FUNCTION offer.enforce_offer_tasks_limit();

CREATE FUNCTION offer.enforce_task_skills_limit() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM offer.tasks WHERE id = NEW.task_id FOR UPDATE;
  IF (SELECT count(*) FROM offer.task_skills WHERE task_id = NEW.task_id) >= 8 THEN
    RAISE EXCEPTION 'TASK_SKILLS_LIMIT' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_task_skills_limit
  BEFORE INSERT ON offer.task_skills
  FOR EACH ROW EXECUTE FUNCTION offer.enforce_task_skills_limit();

CREATE FUNCTION offer.enforce_task_files_limit() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM offer.tasks WHERE id = NEW.task_id FOR UPDATE;
  IF (SELECT count(*) FROM offer.files WHERE task_id = NEW.task_id) >= 10 THEN
    RAISE EXCEPTION 'TASK_FILES_LIMIT' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_files_limit
  BEFORE INSERT ON offer.files
  FOR EACH ROW EXECUTE FUNCTION offer.enforce_task_files_limit();
