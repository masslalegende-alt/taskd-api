-- 001 : extensions, schémas, fonctions utilitaires
-- Prérequis : PostgreSQL 13 ou plus (gen_random_uuid() est natif).

CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- utilisée seulement par le seed de démonstration

CREATE SCHEMA IF NOT EXISTS identity;      -- propriété de identity-service
CREATE SCHEMA IF NOT EXISTS offer;         -- propriété de offer-service

-- Met à jour updated_at automatiquement à chaque UPDATE.
-- On l'attache ensuite à chaque table avec un trigger.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
