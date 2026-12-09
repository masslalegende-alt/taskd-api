-- Vérifie que la base REFUSE bien les données invalides. À lancer après les migrations ET le seed.
-- Chaque bloc tente une opération interdite : si elle réussit par erreur, le test échoue avec SHOULD_HAVE_FAILED.
-- Tout est annulé à la fin (ROLLBACK) : la base reste intacte.
\set ON_ERROR_STOP on
BEGIN;

-- T1 : budget minimum >= maximum (offre)
DO $$ BEGIN
  BEGIN
    INSERT INTO offer.offers (delegator_id, name, budget_min, budget_max)
    VALUES ('11111111-1111-4111-8111-111111111111', 'Offre invalide', 5000, 5000);
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T1 budget_min >= budget_max';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- T2 : email déjà utilisé (même en majuscules : le CHECK impose les minuscules, l'index l'unicité)
DO $$ BEGIN
  BEGIN
    INSERT INTO identity.users (last_name, first_name, username, profession, phone_number, email, password_hash, accepted_cgu_at)
    VALUES ('Test', 'Test', 'autre.nom', 'Testeur', '+22997000009', 'awa@example.com', 'x', now());
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T2 email dupliqué';
  EXCEPTION WHEN unique_violation THEN NULL; END;
END $$;

-- T3 : username dupliqué sans tenir compte de la casse
DO $$ BEGIN
  BEGIN
    INSERT INTO identity.users (last_name, first_name, username, profession, phone_number, email, password_hash, accepted_cgu_at)
    VALUES ('Test', 'Test', 'AWA.HOUNKPE', 'Testeur', '+22997000008', 'nouveau@example.com', 'x', now());
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T3 username dupliqué';
  EXCEPTION WHEN unique_violation THEN NULL; END;
END $$;

-- T4 : une troisième position hors plage (6e profil métier)
DO $$ BEGIN
  BEGIN
    INSERT INTO identity.job_profiles (user_id, title, position)
    VALUES ('22222222-2222-4222-8222-222222222222', 'Sixième profil', 6);
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T4 position 6';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- T5 : deuxième candidature du même collaborateur sur la même tâche
DO $$ BEGIN
  BEGIN
    INSERT INTO offer.applications (task_id, collaborator_id, status)
    VALUES ('bbbbbbbb-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'submitted');
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T5 candidature dupliquée';
  EXCEPTION WHEN unique_violation THEN NULL; END;
END $$;

-- T6 : sélection d'un candidat sans montant convenu
DO $$ BEGIN
  BEGIN
    UPDATE offer.applications SET status = 'selected' WHERE id = 'ffffffff-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T6 selected sans agreed_amount';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- T7 : deux bonnes réponses sur la même question
DO $$ BEGIN
  BEGIN
    INSERT INTO offer.options (question_id, label, is_correct)
    VALUES ('dddddddd-0000-4000-8000-000000000001', 'useRef', true);
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T7 deux bonnes réponses';
  EXCEPTION WHEN unique_violation THEN NULL; END;
END $$;

-- T8 : réponse avec une option qui appartient à une AUTRE question
DO $$ BEGIN
  BEGIN
    INSERT INTO offer.attempts (id, application_id, attempt_number, status, started_at)
    VALUES ('99999999-0000-4000-8000-000000000002', 'ffffffff-0000-4000-8000-000000000001', 2, 'in_progress', now());
    INSERT INTO offer.attempt_answers (attempt_id, question_id, option_id)
    VALUES ('99999999-0000-4000-8000-000000000002', 'dddddddd-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000005');
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T8 option hors question';
  EXCEPTION WHEN foreign_key_violation THEN NULL; END;
END $$;

-- T9 : tentative terminée sans score
DO $$ BEGIN
  BEGIN
    UPDATE offer.attempts SET status = 'completed', score = NULL WHERE id = '99999999-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T9 completed sans score';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- T10 : tâche publiée sans niveau ni budget
DO $$ BEGIN
  BEGIN
    UPDATE offer.tasks SET status = 'published', published_at = now()
    WHERE id = 'bbbbbbbb-0000-4000-8000-000000000002';
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T10 publiée sans budget';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- T11 : plus de 8 compétences sur une tâche (2 existent déjà : on en ajoute 6 valides puis une 9e)
DO $$ BEGIN
  INSERT INTO offer.task_skills (task_id, skill_id)
  SELECT 'bbbbbbbb-0000-4000-8000-000000000001'::uuid, id FROM offer.skills
  WHERE name IN ('Node.js', 'TypeScript', 'PostgreSQL', 'Figma', 'Docker', 'Rédaction technique');
  BEGIN
    INSERT INTO offer.task_skills (task_id, skill_id)
    SELECT 'bbbbbbbb-0000-4000-8000-000000000001'::uuid, id FROM offer.skills WHERE name = 'Tests logiciels';
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T11 9e compétence';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- T12 : plus de 10 tâches dans une offre (2 existent déjà : on en ajoute 8 puis une 11e)
DO $$ BEGIN
  FOR i IN 1..8 LOOP
    INSERT INTO offer.tasks (offer_id, name, description, deadline)
    VALUES ('aaaaaaaa-0000-4000-8000-000000000001', 'Tâche numéro ' || i,
            'Description de test suffisamment longue pour passer la validation.', now() + interval '10 days');
  END LOOP;
  BEGIN
    INSERT INTO offer.tasks (offer_id, name, description, deadline)
    VALUES ('aaaaaaaa-0000-4000-8000-000000000001', 'Tâche en trop',
            'Description de test suffisamment longue pour passer la validation.', now() + interval '10 days');
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T12 11e tâche';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- T13 : note hors de la plage 1 à 5
DO $$ BEGIN
  BEGIN
    INSERT INTO offer.reviews (task_id, author_id, subject_id, subject_role, rating)
    VALUES ('bbbbbbbb-0000-4000-8000-000000000001',
            '11111111-1111-4111-8111-111111111111',
            '22222222-2222-4222-8222-222222222222', 'collaborator', 6);
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T13 note 6';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- T14 : deux avis du même auteur sur le même rôle pour une même tâche
DO $$ BEGIN
  INSERT INTO offer.reviews (task_id, author_id, subject_id, subject_role, rating)
  VALUES ('bbbbbbbb-0000-4000-8000-000000000001',
          '11111111-1111-4111-8111-111111111111',
          '22222222-2222-4222-8222-222222222222', 'collaborator', 5);
  BEGIN
    INSERT INTO offer.reviews (task_id, author_id, subject_id, subject_role, rating)
    VALUES ('bbbbbbbb-0000-4000-8000-000000000001',
            '11111111-1111-4111-8111-111111111111',
            '22222222-2222-4222-8222-222222222222', 'collaborator', 4);
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T14 avis dupliqué';
  EXCEPTION WHEN unique_violation THEN NULL; END;
END $$;

-- T15 : un fichier de 50 Mo + 1 est refusé
DO $$ BEGIN
  BEGIN
    INSERT INTO offer.files (task_id, uploaded_by, name, mime_type, size_bytes, storage_path)
    VALUES ('bbbbbbbb-0000-4000-8000-000000000001',
            '11111111-1111-4111-8111-111111111111',
            'trop-gros.png', 'image/png', 52428801, 'constraint-test-50mb-plus-one');
    RAISE EXCEPTION 'SHOULD_HAVE_FAILED: T15 fichier 50 Mo + 1';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- T16 : un fichier de 50 Mo exactement est accepté
DO $$ BEGIN
  INSERT INTO offer.files (task_id, uploaded_by, name, mime_type, size_bytes, storage_path)
  VALUES ('bbbbbbbb-0000-4000-8000-000000000001',
          '11111111-1111-4111-8111-111111111111',
          '50mo.png', 'image/png', 52428800, 'constraint-test-50mb-exact');
END $$;

ROLLBACK;
\echo 'OK : les 16 tests de contraintes sont passés.'
