# offer-service

Service des offres, tâches et candidatures. Les étapes 8 à 13 exposent les routes des offres, tâches, pièces jointes, quiz, catalogue, candidatures et tentatives de quiz ; `/health` reste disponible sans base ni session. Le contrat est [`docs/taskd-api-contract.openapi.yaml`](../docs/taskd-api-contract.openapi.yaml) ; une explication simple est dans [`docs/explication-offer-service.md`](../docs/explication-offer-service.md).

## Routes implémentées

Toutes les routes métier sont sous `/api/v1` et exigent une session valide. Les routes offres, tâches et sélection exigent le rôle `delegator` :

- `GET /me/offers` : liste paginée, triée du plus récent au plus ancien, recherche `q` (2 caractères minimum, accent-insensible) et filtre `status`.
- `POST /offers` : crée une offre en brouillon.
- `GET /offers/{offer_id}` : lit une offre et ses tâches.
- `PATCH /offers/{offer_id}` : modifie une offre.
- `POST /offers/{offer_id}/publish` : publie une offre si au moins une tâche est complète.

Le statut affiché est dérivé des tâches : `draft`, `pending`, `in_progress` ou `completed`. Le champ `budget_warning` est calculé mais non bloquant.

Routes des tâches (9a) :

- `POST /offers/{offer_id}/tasks` : crée un brouillon avec nom, description et deadline.
- `GET /tasks/{task_id}` : lit une tâche et ses compétences.
- `PATCH /tasks/{task_id}` : mise à jour partielle de l’assistant, y compris les compétences.
- `POST /tasks/{task_id}/publish` : publie une tâche complète.

La deadline doit être au moins le lendemain, une offre contient au plus 10 tâches et le nom d’une tâche est unique dans son offre.

Routes des pièces jointes (9b) :

- `POST /tasks/{task_id}/attachments` : un fichier par requête, type vérifié sur le contenu réel.
- `DELETE /tasks/{task_id}/attachments/{attachment_id}` : suppression du fichier et de sa ligne en base.
- `GET /attachments/{attachment_id}/download-url` : lien signé valable 15 minutes pour le délégueur propriétaire ou un collaborateur sur tâche ouverte/attribuée.
- `GET /attachments/{attachment_id}/file?expires=...&token=...` : téléchargement public avec signature valide.

Limites : 50 Mo par fichier, 10 fichiers et 250 Mo par tâche. Le stockage local `./uploads` est une implémentation de développement derrière `FileStorage`.

Routes du quiz du délégueur (10) :

- `GET /tasks/{task_id}/quiz` : quiz complet avec bonnes réponses, réservé au propriétaire.
- `PUT /tasks/{task_id}/quiz` : crée ou remplace le quiz en une transaction (1 à 30 questions, 2 à 6 options, une seule bonne réponse).

Un quiz est verrouillé dès qu’une tentative existe ; le remplacement répond alors `409 QUIZ_LOCKED`.

Routes du catalogue collaborateur (11) :

- `GET /open-tasks` : tâches publiées, non expirées et avec place libre ; recherche, filtre `skill_ids`, tri par date décroissante et pagination.
- `GET /open-tasks/{task_id}` : détail complet avec `already_applied`.

Les avis existent dans `offer.reviews` et sont exposés au profil public via une route interne, mais le détail d'une tâche renvoie encore `null`, `0` et `[]` (voir `docs/AUDIT_CONTRAT.md`).

Routes des candidatures (12) :

- `POST /tasks/{task_id}/applications` : postule pour un collaborateur avec profil complet (création en `submitted` ou `pending_quiz`).
- `GET /tasks/{task_id}/applications` : liste les candidats du délégueur ; `include_rejected=true` ajoute les candidatures rejetées.
- `DELETE /applications/{application_id}` : retrait par le collaborateur, seulement si la candidature est retirable.
- `POST /applications/{application_id}/accept` : sélectionne un candidat, fixe une réponse sous 48 h et verrouille la tâche pour éviter de dépasser les places.
- `POST /applications/{application_id}/reject` : rejette une candidature avec un motif.
- `POST /applications/{application_id}/retest` : propose un second quiz, une seule fois.
- `POST /applications/{application_id}/respond` : le collaborateur accepte ou refuse dans les 48 h.

Un collaborateur ne peut pas postuler à sa propre tâche ni deux fois à la même tâche. La fiche candidat affichée au délégueur renvoie pour l’instant `avatar_path`, `title` et des statistiques neutres.

Routes du quiz candidat (13) :

- `POST /quiz-attempts` : démarre une invitation « Nouveau quiz » (la tentative 1 démarre avec la candidature).
- `GET /me/quiz-attempts` : liste « Mes tests » (`to_take`, `completed`, `expired`).
- `GET /quiz-attempts/{attempt_id}/current-question` : reprend la question courante après un rechargement.
- `POST /quiz-attempts/{attempt_id}/answers` : enregistre une réponse, une question à la fois.

Le minuteur et le score sont calculés par le serveur. Les options ne contiennent jamais `is_correct`. À la dernière réponse ou à l'expiration, la candidature passe de `pending_quiz` à `submitted`. Le dernier score fait foi.

La route interne `GET /api/v1/internal/users/{user_id}/stats?subject_role=...` sert au profil public de `auth-service` ; elle exige l'en-tête `x-internal-token`.

## Limites connues

- Le détail d'une tâche ouverte et la fiche candidat renvoient des statistiques neutres.
- Les détails de validation zod utilisent toujours le code `INVALID_VALUE`.
- Voir `docs/AUDIT_CONTRAT.md` pour la liste complète des écarts.

## Variables d'environnement

| Variable | Rôle | Statut |
|---|---|---|
| `DATABASE_URL` | Connexion PostgreSQL | Requise au démarrage |
| `PORT` | Port d'écoute | Optionnel, défaut `3002` |
| `AUTH_SERVICE_URL` | URL de base de `auth-service` | Requise, sans slash final |
| `INTERNAL_SERVICE_TOKEN` | Secret partagé avec `auth-service` | Requis |
| `FILE_SIGNING_SECRET` | Signature des liens de téléchargement | Requis, 32 caractères minimum |
| `FILE_STORAGE_DIR` | Dossier local des fichiers | Optionnel, défaut `./uploads` |
| `NODE_ENV` | `development`, `test` ou `production` | Optionnel, défaut `development` |

Copier `.env.example` vers `.env`. Le fichier `.env` est ignoré par Git.

## Décision d’authentification

`offer-service` ne lit pas `identity.sessions`. À chaque requête protégée, il transmet le cookie `taskd_session` à `auth-service` via `GET /api/v1/internal/session`, avec l’en-tête `x-internal-token`. `auth-service` répond avec `user_id`, `role` et `profile_completed`. La déconnexion est donc immédiate, car la session est toujours vérifiée dans sa table d’origine.

Le secret `INTERNAL_SERVICE_TOKEN` doit être identique dans les deux services. Il vient de l’environnement, jamais du code ni de Git. `FILE_SIGNING_SECRET` sert à signer les liens de téléchargement ; `FILE_STORAGE_DIR` choisit le dossier local des fichiers.

## Démarrage

Copier `.env.example` vers `.env`, puis :

```powershell
pnpm install
pnpm dev
```

Le service écoute sur `http://localhost:3002` par défaut. `auth-service` doit tourner sur `3001` pour les routes protégées.

## Vérifications

```powershell
pnpm typecheck
pnpm exec vitest run tests/unit
pnpm test:integration
pnpm build
```

Les tests unitaires simulent `auth-service` avec `fetch` mocké : aucune base ni session réelle n’est nécessaire. Les tests d’intégration utilisent PostgreSQL et les comptes de démonstration du seed.

## Organisation

- `src/config/` : variables d’environnement et connexion PostgreSQL.
- `src/errors/` : erreurs stables au format `{ "error": { "code", "details", "correlation_id" } }`.
- `src/middlewares/` : corrélation, validation zod, `requireAuth`, `requireRole`.
- `src/repositories/` : tout le SQL des offres.
- `src/services/` : règles métier des offres (statut, recherche, publication).
- `src/utils/` : calculs d’affichage et normalisation de la recherche.
- `src/routes/` et `src/controllers/` : `/health` et les routes `/api/v1`.
- `src/server.ts` : seul fichier qui ouvre un port.
