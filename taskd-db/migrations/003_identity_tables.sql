-- 003 : schéma identity (comptes, sessions, CV)

-- ───────────── users ─────────────
CREATE TABLE identity.users (
  id                 uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  last_name          varchar(100)  NOT NULL,
  first_name         varchar(150)  NOT NULL,
  username           varchar(50)   NOT NULL,
  profession         varchar(120)  NOT NULL,
  phone_number       varchar(20)   NOT NULL,
  email              varchar(254)  NOT NULL,
  password_hash      varchar(255)  NOT NULL,      -- jamais renvoyé par l'API
  accepted_cgu_at    timestamptz   NOT NULL,
  email_verified_at  timestamptz,                 -- NULL tant que l'email n'est pas confirmé
  is_suspended       boolean       NOT NULL DEFAULT false,
  avatar_path        varchar(500),
  created_at         timestamptz   NOT NULL DEFAULT now(),
  updated_at         timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT users_phone_format  CHECK (phone_number ~ '^\+[0-9]{8,15}$'),
  CONSTRAINT users_email_lower   CHECK (email = lower(email))   -- le service enregistre l'email en minuscules
);
CREATE UNIQUE INDEX users_email_uq    ON identity.users (email);
CREATE UNIQUE INDEX users_username_uq ON identity.users (lower(username));
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON identity.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── user_roles ─────────────
CREATE TABLE identity.user_roles (
  user_id     uuid         NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  role        varchar(20)  NOT NULL,
  created_at  timestamptz  NOT NULL DEFAULT now(),
  updated_at  timestamptz  NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role),
  CONSTRAINT user_roles_role_valid CHECK (role IN ('delegator', 'collaborator'))
);
CREATE TRIGGER trg_user_roles_updated_at
  BEFORE UPDATE ON identity.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── sessions ─────────────
-- Valide si invalidated_at IS NULL et last_activity_at > now() - interval '7 days'.
CREATE TABLE identity.sessions (
  id                uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid         NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  token_hash        char(64)     NOT NULL,       -- SHA-256 hexadécimal du jeton ; le jeton clair n'est jamais stocké
  last_activity_at  timestamptz  NOT NULL DEFAULT now(),
  invalidated_at    timestamptz,
  created_at        timestamptz  NOT NULL DEFAULT now(),
  updated_at        timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT sessions_token_hash_uq UNIQUE (token_hash)
);
CREATE INDEX sessions_user_id_idx ON identity.sessions (user_id);
CREATE TRIGGER trg_sessions_updated_at
  BEFORE UPDATE ON identity.sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── login_attempts ─────────────
-- Sert à la règle « 5 échecs en 15 minutes ». user_id est NULL si l'identifiant est inconnu.
CREATE TABLE identity.login_attempts (
  id            uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid          REFERENCES identity.users(id) ON DELETE SET NULL,
  identifier    varchar(254)  NOT NULL,           -- email ou username saisi, en minuscules
  ip_address    inet,
  succeeded     boolean       NOT NULL,
  attempted_at  timestamptz   NOT NULL DEFAULT now(),
  created_at    timestamptz   NOT NULL DEFAULT now(),
  updated_at    timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_identifier_idx ON identity.login_attempts (identifier, attempted_at DESC);
CREATE TRIGGER trg_login_attempts_updated_at
  BEFORE UPDATE ON identity.login_attempts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── jetons (confirmation d'email, réinitialisation de mot de passe) ─────────────
CREATE TABLE identity.email_verification_tokens (
  id          uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid         NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  token_hash  char(64)     NOT NULL,
  expires_at  timestamptz  NOT NULL,
  used_at     timestamptz,
  created_at  timestamptz  NOT NULL DEFAULT now(),
  updated_at  timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT email_verification_tokens_hash_uq UNIQUE (token_hash)
);
CREATE INDEX email_verification_tokens_user_idx ON identity.email_verification_tokens (user_id);
CREATE TRIGGER trg_email_verification_tokens_updated_at
  BEFORE UPDATE ON identity.email_verification_tokens
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE identity.password_reset_tokens (
  id          uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid         NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  token_hash  char(64)     NOT NULL,
  expires_at  timestamptz  NOT NULL,
  used_at     timestamptz,
  created_at  timestamptz  NOT NULL DEFAULT now(),
  updated_at  timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT password_reset_tokens_hash_uq UNIQUE (token_hash)
);
CREATE INDEX password_reset_tokens_user_idx ON identity.password_reset_tokens (user_id);
CREATE TRIGGER trg_password_reset_tokens_updated_at
  BEFORE UPDATE ON identity.password_reset_tokens
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── job_profiles ─────────────
CREATE TABLE identity.job_profiles (
  id          uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid         NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  title       varchar(80)  NOT NULL,
  position    smallint     NOT NULL,              -- 1 = titre affiché sous le nom
  created_at  timestamptz  NOT NULL DEFAULT now(),
  updated_at  timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT job_profiles_title_len      CHECK (char_length(title) >= 3),
  CONSTRAINT job_profiles_position_range CHECK (position BETWEEN 1 AND 5),   -- garantit le maximum de 5 profils
  -- DEFERRABLE : permet d'échanger deux positions dans une même transaction.
  CONSTRAINT job_profiles_user_position_uq UNIQUE (user_id, position) DEFERRABLE INITIALLY DEFERRED
);
CREATE UNIQUE INDEX job_profiles_user_title_uq ON identity.job_profiles (user_id, lower(title));
CREATE TRIGGER trg_job_profiles_updated_at
  BEFORE UPDATE ON identity.job_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── cvs ─────────────
CREATE TABLE identity.cvs (
  id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid          NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  headline    varchar(120)  NOT NULL,             -- la « fonction » du CV
  biography   text,
  created_at  timestamptz   NOT NULL DEFAULT now(),
  updated_at  timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT cvs_user_uq        UNIQUE (user_id),  -- un CV par collaborateur
  CONSTRAINT cvs_biography_len  CHECK (biography IS NULL OR char_length(biography) <= 2000)
);
CREATE TRIGGER trg_cvs_updated_at
  BEFORE UPDATE ON identity.cvs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── experiences ─────────────
-- Les dates sont des mois (stockés au 1er jour du mois). « Pas dans le futur » est vérifié par le service :
-- un CHECK avec current_date empêcherait de restaurer une sauvegarde plus tard.
CREATE TABLE identity.experiences (
  id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  cv_id       uuid          NOT NULL REFERENCES identity.cvs(id) ON DELETE CASCADE,
  name        varchar(150)  NOT NULL,
  start_date  date          NOT NULL,
  end_date    date,                                -- NULL = en cours
  activity    text,
  created_at  timestamptz   NOT NULL DEFAULT now(),
  updated_at  timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT experiences_start_first_of_month CHECK (EXTRACT(DAY FROM start_date) = 1),
  CONSTRAINT experiences_end_valid CHECK (
    end_date IS NULL OR (EXTRACT(DAY FROM end_date) = 1 AND end_date >= start_date)
  )
);
CREATE INDEX experiences_cv_idx ON identity.experiences (cv_id);
CREATE TRIGGER trg_experiences_updated_at
  BEFORE UPDATE ON identity.experiences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ───────────── cv_skills ─────────────
CREATE TABLE identity.cv_skills (
  cv_id          uuid          NOT NULL REFERENCES identity.cvs(id) ON DELETE CASCADE,
  skill_id       uuid          NOT NULL REFERENCES offer.skills(id) ON DELETE RESTRICT,  -- clé étrangère entre schémas
  usage_context  varchar(150),
  created_at     timestamptz   NOT NULL DEFAULT now(),
  updated_at     timestamptz   NOT NULL DEFAULT now(),
  PRIMARY KEY (cv_id, skill_id)
);
CREATE INDEX cv_skills_skill_idx ON identity.cv_skills (skill_id);
CREATE TRIGGER trg_cv_skills_updated_at
  BEFORE UPDATE ON identity.cv_skills
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
