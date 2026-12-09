-- Seed de DÉMONSTRATION (développement uniquement, jamais en production).
-- Les UUID fixes sont ceux attendus par tests/constraints_test.sql : ne pas les changer.
-- Les insertions sont idempotentes pour permettre de relancer seed.sh sans doublons.

-- pgcrypto calcule le même hash que le service : SHA-256 en hexadécimal, puis bcrypt.
INSERT INTO identity.users (
  id, last_name, first_name, username, profession, phone_number,
  email, password_hash, accepted_cgu_at, email_verified_at, active_role
)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'Djonou', 'Kofi', 'kofi.djonou',
   'Chef de projet', '+22997000001', 'kofi@example.com',
   crypt(encode(digest('Password123', 'sha256'), 'hex'), gen_salt('bf', 12)),
   now(), now(), 'delegator'),
  ('22222222-2222-4222-8222-222222222222', 'Hounkpe', 'Awa', 'awa.hounkpe',
   'Développeuse front-end', '+22997000002', 'awa@example.com',
   crypt(encode(digest('Password123', 'sha256'), 'hex'), gen_salt('bf', 12)),
   now(), now(), 'collaborator'),
  ('33333333-3333-4333-8333-333333333333', 'Dossou', 'Yao', 'yao.dossou',
   'Consultant', '+22997000003', 'yao@example.com',
   crypt(encode(digest('Password123', 'sha256'), 'hex'), gen_salt('bf', 12)),
   now(), now(), 'collaborator')
ON CONFLICT DO NOTHING;

INSERT INTO identity.user_roles (user_id, role)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'delegator'),
  ('22222222-2222-4222-8222-222222222222', 'collaborator'),
  ('33333333-3333-4333-8333-333333333333', 'collaborator'),
  ('33333333-3333-4333-8333-333333333333', 'delegator')
ON CONFLICT DO NOTHING;

-- Cinq profils métier permettent au test T4 de vérifier la limite de position.
-- PostgreSQL refuse ON CONFLICT sur une contrainte DEFERRABLE : on teste donc l'existence avant d'insérer.
INSERT INTO identity.job_profiles (user_id, title, position)
SELECT v.user_id, v.title, v.position
FROM (VALUES
  ('22222222-2222-4222-8222-222222222222'::uuid, 'Développement web', 1),
  ('22222222-2222-4222-8222-222222222222'::uuid, 'Intégration React', 2),
  ('22222222-2222-4222-8222-222222222222'::uuid, 'Tests logiciels', 3),
  ('22222222-2222-4222-8222-222222222222'::uuid, 'Accessibilité', 4),
  ('22222222-2222-4222-8222-222222222222'::uuid, 'Performance web', 5),
  ('33333333-3333-4333-8333-333333333333'::uuid, 'Gestion de projet', 1)
) AS v(user_id, title, position)
WHERE NOT EXISTS (
  SELECT 1 FROM identity.job_profiles jp
  WHERE jp.user_id = v.user_id AND jp.position = v.position
);

-- Les compétences appartiennent au référentiel offer ; identity ne fait que les lire.
INSERT INTO offer.skills (name)
VALUES
  ('React'), ('GitHub'), ('Node.js'), ('TypeScript'), ('PostgreSQL'),
  ('Figma'), ('Docker'), ('Rédaction technique'), ('Tests logiciels')
ON CONFLICT DO NOTHING;

INSERT INTO identity.cvs (id, user_id, headline, biography)
VALUES (
  'cccccccc-0000-4000-8000-000000000001',
  '22222222-2222-4222-8222-222222222222',
  'Développeuse front-end',
  'Développeuse front-end spécialisée en React et accessibilité.'
)
ON CONFLICT DO NOTHING;

INSERT INTO identity.experiences (id, cv_id, name, start_date, end_date, activity)
VALUES (
  'cccccccc-0000-4000-8000-000000000003',
  'cccccccc-0000-4000-8000-000000000001',
  'Intégration front-end', DATE '2024-01-01', NULL,
  'Intégration d''interfaces React accessibles.'
)
ON CONFLICT DO NOTHING;

INSERT INTO identity.cv_skills (cv_id, skill_id, usage_context)
SELECT 'cccccccc-0000-4000-8000-000000000001'::uuid, id, 'Projets React'
FROM offer.skills
WHERE name IN ('React', 'GitHub')
ON CONFLICT DO NOTHING;

INSERT INTO offer.offers (id, delegator_id, name, description, status, budget_min, budget_max, published_at)
VALUES (
  'aaaaaaaa-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'Refonte du site vitrine',
  'Refonte complète du site vitrine avec une interface responsive.',
  'published', 100000, 500000, now()
)
ON CONFLICT DO NOTHING;

-- La seconde tâche reste un brouillon incomplet pour le test T10.
INSERT INTO offer.tasks (id, offer_id, name, description, deadline, status, required_level, budget_min, budget_max, published_at)
VALUES
  ('bbbbbbbb-0000-4000-8000-000000000001',
   'aaaaaaaa-0000-4000-8000-000000000001',
   'Intégration React',
   'Intégrer les maquettes validées en composants React responsive.',
   now() + interval '10 days', 'published', 'intermediate', 50000, 150000, now()),
  ('bbbbbbbb-0000-4000-8000-000000000002',
   'aaaaaaaa-0000-4000-8000-000000000001',
   'Maquette Figma',
   'Proposer une maquette Figma pour la page d''accueil du site.',
   now() + interval '20 days', 'draft', NULL, NULL, NULL, NULL)
ON CONFLICT DO NOTHING;

-- Deux compétences existent déjà ici : le test T11 en ajoute six puis une neuvième.
INSERT INTO offer.task_skills (task_id, skill_id)
SELECT 'bbbbbbbb-0000-4000-8000-000000000001'::uuid, id
FROM offer.skills
WHERE name IN ('React', 'GitHub')
ON CONFLICT DO NOTHING;

INSERT INTO offer.applications (id, task_id, collaborator_id, status, motivation_message)
VALUES (
  'ffffffff-0000-4000-8000-000000000001',
  'bbbbbbbb-0000-4000-8000-000000000001',
  '22222222-2222-4222-8222-222222222222',
  'submitted',
  'Je suis disponible pour intégrer la maquette en React.'
)
ON CONFLICT DO NOTHING;

INSERT INTO offer.quizzes (id, task_id, title)
VALUES (
  'cccccccc-0000-4000-8000-000000000002',
  'bbbbbbbb-0000-4000-8000-000000000001',
  'Quiz intégration React'
)
ON CONFLICT DO NOTHING;

INSERT INTO offer.questions (id, quiz_id, position, statement, duration_seconds)
VALUES
  ('dddddddd-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000002', 1,
   'Quel hook React permet de gérer un état local ?', 60),
  ('dddddddd-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000002', 2,
   'React est-il une bibliothèque d''interface utilisateur ?', 60)
ON CONFLICT DO NOTHING;

-- L'option eeeeeeee-...-0005 appartient à la question 2 : le test T8 l'utilise
-- pour vérifier qu'une réponse ne peut pas venir d'une autre question.
INSERT INTO offer.options (id, question_id, label, is_correct)
VALUES
  ('eeeeeeee-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000001', 'useState', true),
  ('eeeeeeee-0000-4000-8000-000000000002', 'dddddddd-0000-4000-8000-000000000001', 'useMemo', false),
  ('eeeeeeee-0000-4000-8000-000000000003', 'dddddddd-0000-4000-8000-000000000001', 'useEffect', false),
  ('eeeeeeee-0000-4000-8000-000000000004', 'dddddddd-0000-4000-8000-000000000001', 'useReducer', false),
  ('eeeeeeee-0000-4000-8000-000000000005', 'dddddddd-0000-4000-8000-000000000002', 'Non, c''est un framework CSS', false),
  ('eeeeeeee-0000-4000-8000-000000000006', 'dddddddd-0000-4000-8000-000000000002', 'Oui', true)
ON CONFLICT DO NOTHING;

INSERT INTO offer.attempts (id, application_id, attempt_number, status, started_at, expires_at)
VALUES (
  '99999999-0000-4000-8000-000000000001',
  'ffffffff-0000-4000-8000-000000000001',
  1, 'in_progress', now(), now() + interval '1 hour'
)
ON CONFLICT DO NOTHING;
