# Prompt 02 — Le détail de chaque étape

Pour chaque étape, utilise le prompt 01 (« continuer ») en remplaçant le numéro, et ajoute le texte de l'étape ci-dessous. Une étape = une session = un commit.

Références communes : `docs/taskd-api-contract.openapi.yaml` (routes et champs), les migrations de `taskd-db/migrations` (tables et colonnes), `docs/Cahier_des_charges_TaskD_-_IWEY.pdf` (règles et user stories).

---

## Étape 1 — identity-service : socle

```text
Mets en place le socle technique d'identity-service selon la structure de AGENTS.md §5, sans aucune route métier.
- Crée les dossiers manquants et déplace dans la bonne structure ce qui existe déjà (serveur Express avec /health, connexion pg).
- Config : src/config/env.ts (lit .env, refuse de démarrer si DATABASE_URL manque), src/config/db.ts (pool pg), fichier .env.example sans secret.
- Erreurs : classe AppError(statusCode, code, details) ; middleware d'erreurs qui renvoie le format du contrat ; gestion du 404 ; identifiant de requête (correlation_id).
- Validation : middleware zod qui renvoie 422 VALIDATION_ERROR avec details [{field, code}].
- Sécurité de base : helmet, cors (origine dans FRONTEND_ORIGIN, credentials true), cookie-parser, express.json avec limite de taille.
- Traduction des erreurs PostgreSQL (23505 doublon selon le nom de la contrainte ; 23514 avec le message OFFER_TASKS_LIMIT, TASK_SKILLS_LIMIT ou TASK_FILES_LIMIT).
- Routes sous /api/v1, plus /health.
- Vitest et Supertest installés, un premier test sur /health, scripts « test » et « typecheck ».
Critère : pnpm typecheck et pnpm test sans erreur.
```

## Étape 2 — POST /auth/register (US-03, US-04)

```text
Implémente POST /api/v1/auth/register selon le contrat.
- Corps : role (delegator ou collaborator), last_name, first_name, phone_number (^\+[0-9]{8,15}$), email, profession, password (8 caractères minimum, une lettre et un chiffre), accept_cgu (doit être true). Schéma zod dans src/schemas.
- username généré par le serveur à partir de prénom.nom (minuscules, sans accents, un nombre ajouté si déjà pris).
- Dans UNE transaction : insérer l'utilisateur (email en minuscules, hash bcrypt, accepted_cgu_at), insérer la ligne dans identity.user_roles, créer la session (jeton aléatoire de 32 octets, seul le hash SHA-256 en base), créer le jeton de confirmation d'email (hash SHA-256, valable 24 h).
- L'envoi d'email passe par une interface EmailSender ; en développement, une implémentation qui affiche le lien dans la console.
- Réponse 201 avec le schéma User du contrat et le cookie taskd_session. Jamais de password_hash dans la réponse.
- Erreurs : 409 EMAIL_ALREADY_USED, 422 VALIDATION_ERROR.
- Tests unitaires (génération du username, règles du mot de passe) et d'intégration (succès, email déjà pris, mot de passe trop court, cgu non acceptées). Les tests créent des emails uniques et nettoient après eux.
```

## Étape 3 — Connexion, déconnexion, /me (US-05, US-06)

```text
Implémente POST /auth/login, POST /auth/logout et GET /me, plus les middlewares requireAuth et requireRole.
- login : identifiant = email (insensible à la casse) ou username. Mauvais identifiant ou mauvais mot de passe : même réponse 401 INVALID_CREDENTIALS. Compte suspendu : 403 ACCOUNT_SUSPENDED.
- Verrouillage : 5 échecs en 15 minutes pour un même identifiant (table identity.login_attempts, identifiants inconnus compris) : 429 ACCOUNT_LOCKED avec en-tête Retry-After. Chaque tentative est enregistrée, réussie ou non.
- Session : valide si invalidated_at est NULL et last_activity_at date de moins de 7 jours ; chaque requête authentifiée met last_activity_at à jour.
- logout : invalide la session côté serveur, supprime le cookie, répond 204.
- requireAuth : 401 UNAUTHENTICATED. requireRole('delegator' | 'collaborator') : 403 FORBIDDEN.
- GET /me : schéma User du contrat avec roles et profile_completed (true seulement pour un collaborateur qui a un CV avec fonction, au moins une expérience et au moins une compétence). unread_notifications et unread_messages à 0 pour l'instant.
- Tests : succès avec awa@example.com / Password123, mauvais mot de passe, verrouillage au 6e essai, /me sans cookie, /me avec cookie, logout puis /me (401).
```

## Étape 4 — Mot de passe oublié (US-40) et confirmation d'email

```text
Implémente POST /auth/password/forgot et POST /auth/password/reset.
- forgot : répond toujours 202, que l'email existe ou non. Si le compte existe : jeton dans identity.password_reset_tokens (hash SHA-256, valable 1 heure), lien envoyé par EmailSender.
- reset : vérifie que le jeton n'est ni expiré ni utilisé, change le mot de passe (mêmes règles qu'à l'inscription), marque le jeton utilisé et invalide toutes les autres sessions de l'utilisateur, dans une transaction. Erreur : 400 INVALID_OR_EXPIRED_TOKEN.
- La confirmation d'email (US-03) n'a pas de route dans le contrat : NE L'IMPLÉMENTE PAS. Propose le texte exact d'une route POST /auth/email/verify à ajouter au contrat, explique l'effet pour le frontend, et attends mon accord.
- Tests : forgot (202 dans les deux cas), reset valide, reset avec jeton déjà utilisé, reset avec jeton expiré.
```

## Étape 5 — Profils métier, CV, compétences, profil public (US-07, 08, 09)

```text
Implémente dans identity-service : GET/POST /me/job-profiles, PATCH/DELETE /me/job-profiles/{id}, GET/PUT /me/cv, GET /skills, GET /collaborators/{user_id}/profile.
- Profils métier : réservés au rôle collaborator, 5 maximum (la base garantit la position 1 à 5), pas de doublon insensible à la casse (409). La position 1 est le titre affiché.
- CV : PUT remplace en une transaction la fonction, la biographie, les expériences et les compétences. Dates des expériences au format AAAA-MM ; vérifie dans le service qu'elles ne sont pas dans le futur.
- GET /skills : recherche par nom ; lit offer.skills (lecture seule autorisée pour le rôle identity_service).
- Profil public : email et téléphone seulement pour un délégueur dont une tâche a reçu une candidature de ce collaborateur. Comme les candidatures sont dans le schéma offer, que le rôle identity_service ne peut pas lire : NE contourne PAS ce droit. Renvoie ces champs absents pour l'instant, note la limite dans le rapport et propose une solution (étape 12).
- Tests d'intégration pour chaque route, y compris les refus de rôle.
```

## Étape 6 — Tests complets et documentation d'identity-service

```text
Relis tout identity-service et complète :
- les tests manquants pour atteindre les scénarios d'acceptation du cahier des charges liés à l'identité ;
- le README du service (installation, variables d'environnement, commandes, liste des routes) ;
- le fichier docs/explication-identity-service.md, en français simple : pour chaque route, ce qu'elle fait, les tables qu'elle touche, les règles de gestion appliquées (avec les numéros de US), et cinq notions que je dois savoir expliquer à l'oral : hachage de mot de passe, session par cookie, transaction, séparation en couches, requête paramétrée.
Ne change aucun comportement : si tu trouves un bug, signale-le et attends mon accord.
```

## Étape 7 — Décision d'authentification entre services, puis socle offer-service

```text
Problème à résoudre : offer-service doit savoir qui est l'utilisateur connecté, mais les sessions sont dans le schéma identity, que offer_service ne peut pas lire.
1. Propose-moi 2 ou 3 solutions réalistes (ex. route interne de validation de session dans identity-service ; vérification par la passerelle ; autre). Pour chacune, explique en langage simple le principe, les avantages, les risques de sécurité et l'effort. Recommande-en une. Ne code rien et attends ma décision.
2. Après ma décision seulement : crée le socle d'offer-service avec la MÊME structure et les mêmes middlewares qu'identity-service (config, erreurs, validation, requireAuth selon la solution choisie, requireRole), avec /health et des tests. Aucune route métier.
```

## Étape 8 — Offres (US-10, 15, 16, 44)

```text
Implémente dans offer-service : POST /offers, GET /me/offers, GET/PATCH /offers/{id}, POST /offers/{id}/publish.
- Réservé au rôle delegator ; un délégueur ne voit et ne modifie JAMAIS les offres d'un autre (404 ou 403 selon le contrat).
- GET /me/offers : tri du plus récent au plus ancien, recherche insensible à la casse et aux accents (2 caractères minimum), filtre status, pagination 5 par page.
- Publication : refusée (422) sans au moins une tâche complète. Le statut pending / in_progress / completed se DÉDUIT des tâches, il n'est pas stocké.
- budget_warning : vrai si la somme des budgets max des tâches dépasse le budget max de l'offre (non bloquant).
- Tests d'intégration, y compris l'isolation entre deux délégueurs.
```

## Étape 9 — Tâches, assistant en étapes, pièces jointes (US-11, 12, 13)

```text
Implémente : POST /offers/{offer_id}/tasks, GET/PATCH /tasks/{id}, POST /tasks/{id}/publish, POST /tasks/{id}/attachments, DELETE /tasks/{id}/attachments/{attachment_id}, GET /attachments/{id}/download-url.
- Brouillon : PATCH partiel à chaque étape de l'assistant ; niveau et budget deviennent obligatoires à la publication (la base le garantit aussi).
- Vérifie dans le service : deadline au moins demain, 1 à 8 compétences, nom unique dans l'offre (409), 10 tâches maximum par offre.
- Pièces jointes : types jpg, png, pdf, docx, ppt, pptx vérifiés sur le CONTENU réel du fichier (pas seulement l'extension) ; 50 Mo par fichier, 250 Mo et 10 fichiers par tâche ; stockage derrière une interface FileStorage (implémentation locale en développement) ; lien de téléchargement signé valable 15 minutes.
- Tests : succès, refus de chaque règle, accès d'un autre délégueur refusé.
```

## Étape 10 — Quiz du délégueur (US-14, 45)

```text
Implémente GET et PUT /tasks/{task_id}/quiz.
- PUT remplace le quiz en une transaction : 1 à 30 questions, 2 à 6 options par question, exactement une bonne réponse, positions renumérotées.
- Refus 409 QUIZ_LOCKED dès qu'un candidat a commencé le quiz.
- GET (propriétaire) renvoie les bonnes réponses ; aucune route destinée au candidat ne doit JAMAIS les renvoyer.
- Tests, y compris le verrouillage.
```

## Étape 11 — Parcourir les tâches ouvertes (US-20, 21)

```text
Implémente GET /open-tasks et GET /open-tasks/{task_id} pour les collaborateurs.
- Seulement les tâches publiées, non annulées, deadline non dépassée, avec au moins une place libre (places_count moins les candidatures selected et accepted).
- Recherche texte et filtre skill_ids (au moins une compétence), tri du plus récent au plus ancien, pagination 10 par page ; already_applied pour l'utilisateur connecté.
- Le détail inclut la réputation du délégueur ; les données d'avis n'existent pas encore dans ce service : renvoie null ou une liste vide et note la limite dans le rapport.
- Tests, y compris une tâche complète ou expirée qui n'apparaît pas.
```

## Étape 12 — Candidatures et sélection (US-22, 16, 17, 18)

```text
Implémente POST et GET /tasks/{task_id}/applications, DELETE /applications/{id}, POST /applications/{id}/accept, /reject, /retest, /respond.
- Candidature : profil collaborateur complet (403 PROFILE_INCOMPLETE), une seule par tâche (409 ALREADY_APPLIED), pas sur sa propre tâche (403 OWN_TASK), tâche ouverte (409 TASK_NOT_OPEN). Avec quiz : statut pending_quiz ; sans quiz : submitted.
- accept : transaction avec verrou de la tâche (SELECT ... FOR UPDATE) pour qu'il n'y ait jamais plus de candidats retenus que de places (409 NO_PLACES_LEFT) ; montant convenu obligatoire ; candidature selected, délai de réponse de 48 h ; tâche assigned quand toutes les places sont prises.
- Explique-moi pourquoi le verrou est nécessaire, avec un exemple simple de deux clics simultanés.
- Résout la limite de l'étape 5 (coordonnées du candidat dans le profil public) en proposant une solution compatible avec la décision de l'étape 7 ; attends mon accord.
- Tests de concurrence : deux sélections simultanées pour la dernière place.
```

## Étape 13 — Passage du quiz par le candidat (US-23, 24, 25)

```text
Implémente POST /quiz-attempts, GET /me/quiz-attempts, GET /quiz-attempts/{id}/current-question, POST /quiz-attempts/{id}/answers.
- Le serveur calcule le minuteur (expires_at) et le score ; le client n'envoie jamais de score. Les options renvoyées ne contiennent jamais is_correct.
- Une question à la fois, pas de retour en arrière, une seule réponse par question. À la dernière réponse ou à l'expiration, la tentative est terminée et la candidature passe de pending_quiz à submitted.
- Nouveau quiz demandé par le délégueur : tentative 2 en statut invited ; le dernier score fait foi.
- Tests : parcours complet, expiration, réponse à une question hors ordre, option d'une autre question.
```

## Étape 14 — Finalisation et préparation de l'oral

```text
Fais la relecture finale des deux services :
- cohérence de chaque route avec le contrat (champ par champ) : tableau des écarts ;
- aucun secret dans les fichiers, .env.example à jour, .gitignore correct ;
- tous les tests et typecheck au vert ;
- README de chaque service à jour ;
- docs/explication-offer-service.md, dans le style de celui d'identity-service ;
- docs/FICHE_ORAL.md : en français simple, un résumé de mon travail en 10 points, les 10 questions qu'un jury pourrait me poser avec les réponses, et un schéma texte du parcours d'une requête (route, contrôleur, service, dépôt, base).
```
