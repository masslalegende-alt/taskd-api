-- 005 : schéma offer, partie quiz

-- ───────────── quizzes ─────────────
CREATE TABLE offer.quizzes (
  id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id     uuid          NOT NULL REFERENCES offer.tasks(id) ON DELETE CASCADE,
  title       varchar(150)  NOT NULL,
  created_at  timestamptz   NOT NULL DEFAULT now(),
  updated_at  timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT quizzes_task_uq UNIQUE (task_id)      -- au plus un quiz par tâche
);
CREATE TRIGGER trg_quizzes_updated_at
  BEFORE UPDATE ON offer.quizzes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── questions ─────────────
CREATE TABLE offer.questions (
  id                uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id           uuid          NOT NULL REFERENCES offer.quizzes(id) ON DELETE CASCADE,
  position          smallint      NOT NULL,
  statement         varchar(500)  NOT NULL,
  duration_seconds  integer       NOT NULL DEFAULT 60,
  created_at        timestamptz   NOT NULL DEFAULT now(),
  updated_at        timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT questions_position_range  CHECK (position BETWEEN 1 AND 30),   -- garantit 30 questions maximum
  CONSTRAINT questions_statement_len   CHECK (char_length(statement) >= 10),
  CONSTRAINT questions_duration_pos    CHECK (duration_seconds > 0),
  CONSTRAINT questions_quiz_position_uq UNIQUE (quiz_id, position)
);
CREATE TRIGGER trg_questions_updated_at
  BEFORE UPDATE ON offer.questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── options ─────────────
-- De 2 à 6 options et « au moins une bonne réponse » sont vérifiés par le service à l'enregistrement du quiz.
CREATE TABLE offer.options (
  id           uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id  uuid          NOT NULL REFERENCES offer.questions(id) ON DELETE CASCADE,
  label        varchar(300)  NOT NULL,
  is_correct   boolean       NOT NULL DEFAULT false,
  created_at   timestamptz   NOT NULL DEFAULT now(),
  updated_at   timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT options_question_label_uq UNIQUE (question_id, label),
  -- Cible de la clé étrangère composée de attempt_answers (l'option appartient bien à la question).
  CONSTRAINT options_question_id_uq    UNIQUE (question_id, id)
);
-- Au plus une bonne réponse par question.
CREATE UNIQUE INDEX options_one_correct_uq ON offer.options (question_id) WHERE is_correct;
CREATE TRIGGER trg_options_updated_at
  BEFORE UPDATE ON offer.options
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── attempts ─────────────
-- Tentative 1 : créée au démarrage du quiz (in_progress). Tentative 2 : créée en 'invited' par « Nouveau quiz ».
CREATE TABLE offer.attempts (
  id              uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id  uuid         NOT NULL REFERENCES offer.applications(id) ON DELETE CASCADE,
  attempt_number  smallint     NOT NULL,
  status          varchar(20)  NOT NULL,
  started_at      timestamptz,
  expires_at      timestamptz,                     -- calculé par le serveur
  submitted_at    timestamptz,
  score           smallint,
  created_at      timestamptz  NOT NULL DEFAULT now(),
  updated_at      timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT attempts_application_number_uq UNIQUE (application_id, attempt_number),
  CONSTRAINT attempts_number_valid  CHECK (attempt_number IN (1, 2)),
  CONSTRAINT attempts_status_valid  CHECK (status IN ('invited', 'in_progress', 'completed', 'expired')),
  CONSTRAINT attempts_score_range   CHECK (score IS NULL OR score BETWEEN 0 AND 100),
  CONSTRAINT attempts_started_unless_invited CHECK (status = 'invited' OR started_at IS NOT NULL),
  CONSTRAINT attempts_score_iff_completed    CHECK ((score IS NOT NULL) = (status = 'completed'))
);
CREATE TRIGGER trg_attempts_updated_at
  BEFORE UPDATE ON offer.attempts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── attempt_answers ─────────────
CREATE TABLE offer.attempt_answers (
  attempt_id   uuid         NOT NULL REFERENCES offer.attempts(id) ON DELETE CASCADE,
  question_id  uuid         NOT NULL,
  option_id    uuid         NOT NULL,
  answered_at  timestamptz  NOT NULL DEFAULT now(),
  created_at   timestamptz  NOT NULL DEFAULT now(),
  updated_at   timestamptz  NOT NULL DEFAULT now(),
  PRIMARY KEY (attempt_id, question_id),           -- une seule réponse par question
  CONSTRAINT attempt_answers_option_in_question
    FOREIGN KEY (question_id, option_id) REFERENCES offer.options (question_id, id) ON DELETE RESTRICT
);
CREATE TRIGGER trg_attempt_answers_updated_at
  BEFORE UPDATE ON offer.attempt_answers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
