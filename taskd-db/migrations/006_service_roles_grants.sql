-- 006 : un rôle PostgreSQL par service, chacun n'écrit que dans son schéma.
-- Les rôles sont créés SANS connexion et SANS mot de passe : le mot de passe ne se met jamais dans un fichier versionné.
-- Pour les activer : ALTER ROLE identity_service LOGIN PASSWORD '...'; (voir le README)

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'identity_service') THEN
    CREATE ROLE identity_service NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'offer_service') THEN
    CREATE ROLE offer_service NOLOGIN;
  END IF;
END
$$;

-- identity-service : écrit dans identity, lit le référentiel offer.skills
GRANT USAGE ON SCHEMA identity TO identity_service;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA identity TO identity_service;
ALTER DEFAULT PRIVILEGES IN SCHEMA identity GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO identity_service;
GRANT USAGE ON SCHEMA offer TO identity_service;
GRANT SELECT ON offer.skills TO identity_service;

-- offer-service : écrit dans offer, lit seulement identity.users et identity.user_roles
GRANT USAGE ON SCHEMA offer TO offer_service;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA offer TO offer_service;
ALTER DEFAULT PRIVILEGES IN SCHEMA offer GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO offer_service;
GRANT USAGE ON SCHEMA identity TO offer_service;
GRANT SELECT ON identity.users, identity.user_roles TO offer_service;
-- Le service offer lit le CV et les profils des candidats via l'API interne d'identity-service, pas directement en base.
