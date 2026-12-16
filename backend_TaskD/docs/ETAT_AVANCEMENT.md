# TaskD backend — État d'avancement

> Fichier tenu à jour par l'agent à la fin de chaque étape. C'est la MÉMOIRE du projet : l'agent ne se souvient pas des conversations passées, il se souvient de ce fichier.

Dernière mise à jour : 2026-12-16
Périmètre : backend uniquement. `auth-service` est intégré au dépôt racine depuis le 2026-11-27 ; `identity-service` reste à créer (code équivalent dans `auth-service`) ; `offer-service` contient les routes des étapes 8 à 13 ; `taskd-db` est la base partagée.

## Suivi des étapes

| # | Étape | État | Preuve de vérification | Commit |
|---|---|---|---|---|
| 0 | Base de données : 7 migrations, seed, 12 tests de contraintes | Fait (base temporaire `taskd_scripts_check`) | Scripts officiels : 7 migrations, seed idempotent, `OK : les 12 tests de contraintes sont passés` | |
| A | auth-service : suppression des doublons (contrat, scaffolding, hachage, alias de rôle, erreurs) | Fait | `pnpm build` et `pnpm test` : exit 0 | |
| B | Restauration des 3 fichiers corrompus (seed, README DB, test e2e) | Fait | `tsc --noEmit` exit 0, `pnpm build` exit 0, `pnpm test` 1/1, `pnpm test:e2e` 10/10 | |
| 1 | identity-service : socle (structure Express/zod, erreurs, validation, middlewares) | À faire | code équivalent dans auth-service (NestJS), hors structure prévue | |
| 2 | POST /auth/register (US-03, US-04) | À vérifier | utilisateur, rôle et jeton de confirmation dans une transaction ; session créée juste après | |
| 3 | POST /auth/login, /auth/logout, GET /me, PATCH /auth/active-role (US-05, US-06) | Fait | e2e 12/12 au vert, dont verrouillage 429, suspension 403 et changement de rôle 200/403/422 | |
| 4 | Mot de passe oublié et réinitialisation (US-40) | Fait | forgot 202 (email connu/inconnu), reset 204, jeton utilisé/expiré 400, sessions révoquées ; e2e 25/25 | |
| 4b | Confirmation d'email (US-03) | Fait | `POST /auth/email/verify` 204/400/422, jeton 24 h en transaction, e2e 25/25 | |
| 5 | Profils métier, CV, compétences, profil public (US-07, 08, 09) | Fait | routes 5a/5b/5c testées, e2e 25/25 ; champs offer volontairement neutres (voir limites) | |
| 6 | Tests complets et documentation du service conservé (`auth-service`) | Fait | typecheck/build/lint exit 0, 18 tests unitaires au vert ; README mis à jour ; e2e finalement relancé en étape X (26/26) | |
| 7 | Décision d'authentification entre services + socle offer-service | Fait | choix : validation interne du cookie ; auth 20 unitaires, offer 9 tests, typecheck/build OK ; e2e auth relancé en étape X (26/26) | |
| 8 | Offres (US-10, 15, 16, 44) | Fait | typecheck/build OK, 15 tests unitaires et 6 tests d'intégration au vert | |
| 9 | Tâches, assistant, pièces jointes (US-11, 12, 13) | Fait | typecheck/build, 28 unitaires et 10 intégration au vert | |
| 10 | Quiz du délégueur (US-14, 45) | Fait | typecheck/build, 31 unitaires et 13 intégration au vert | |
| 11 | Parcourir les tâches ouvertes (US-20, 21) | Fait | typecheck/build, 33 unitaires et 16 intégration au vert | |
| 12 | Candidatures et sélection (US-22, 16, 17, 18) | Fait | typecheck/build OK, 40 unitaires et 20 intégration au vert, e2e auth 26/26 | |
| 12b | Migration `008` : statuts tâches et table d’avis | Fait | migration appliquée sur `taskd`, 14 tests de contraintes au vert | |
| 13 | Passage du quiz par le candidat (US-23, 24, 25) | Fait | typecheck/build OK, 59 unitaires et 31 intégration au vert ; parcours, expiration, hors ordre, option étrangère et retest couverts | `bac214d` (avec l'API interne de statistiques, dépendance dans `app.ts`) |
| 14 | Finalisation : relecture, documentation, fiche pour l'oral | Fait | audit 43 opérations dans `docs/AUDIT_CONTRAT.md` ; auth 24 unitaires + 26 e2e + build OK, lint OK avec 22 avertissements ; offer 90 tests + typecheck + build OK ; README, `.env.example`, `.gitignore` et 3 documents créés/mis à jour | `7bd4154` |
| 15 | Correction : corps de `POST /offers/{id}/publish` | Fait | typecheck OK et 4 tests d'intégration des offres au vert ; la réponse contient `id` et `tasks` | `efc59d6` |
| 16 | Correction : quiz valide avant publication d'une tâche | Fait | typecheck OK, 9 unitaires et 3 intégration des tâches au vert ; détail `quiz/INVALID_QUIZ` vérifié | `e041e9b` |
| 17 | Correction : tous les rôles dans `User.roles` | Fait | build OK, 24 unitaires et 26 e2e auth au vert ; `GET /me` renvoie `['collaborator', 'delegator']` | `861696d` |
| 18 | Correction : `title` optionnel au `PATCH /me/job-profiles/{id}` | Fait | build OK, 24 unitaires et 26 e2e auth au vert ; `{}` → 200 sans modifier le titre | `27b6da6` |
| 19 | Correction : `PUT /me/cv` avec seulement `function` | Fait | build OK, 24 unitaires et 27 e2e auth au vert ; listes absentes remplacées par `[]` | `13787db` |
| 20 | Règle US-45 : durée totale du quiz 1-60 min | Fait | typecheck OK, 23 fichiers et 93 tests offer au vert ; bornes vérifiées au `PUT` et avant publication | `cbe8ffd` |
| 21 | Coordonnées du profil public pour un délégueur autorisé | Fait | build auth OK, 25 unitaires et 27 e2e ; offer typecheck OK et 96 tests ; route interne de contact testée | |
| 22 | Chargement du `.env` au démarrage de auth-service | Fait | build OK, 30 tests unitaires et 27 tests e2e au vert ; serveur HTTP 200 sur le port 3001 | |
| 23 | Vérification de compatibilité avec tasd_frontend | Fait | passerelle **permanente** `backend_TaskD/gateway` sur 8080 (remplace la passerelle temporaire de l'étape BX, arrêtée le 2026-12-01) ; les 38 chemins du contrat sont routés sans trou ; test HTTP via 8080 : login 200, `GET /me` 200, `GET /me/offers` 200, `GET /skills` 200, `GET /offers/{id}` 200, chemin inconnu 404 `NOT_FOUND` ; **test navigateur** : login `kofi` sur `localhost:3000` → `/dashboard/offers` avec `GET /api/v1/me/offers` 200 (2 appels), zéro erreur console | |
| D1 | Préparation du déploiement : dépôts GitHub séparés | En cours | dépôt privé `taskd-api` poussé sur `main` ; clone serveur synchronisé au commit `2d7fdd3` avec une clé SSH dédiée ; clone frontend `marcelalle-dev/tasd_frontend` vérifié par `npm run lint` et `npm run build` (14 routes générées) ; son workflow CI est à préparer | |
| D2 | Dockerfiles et composition du backend | À vérifier | Dockerfiles Node 24.13.0 et pnpm 12.14.0 ajoutés pour auth-service, offer-service et gateway ; scripts de dépendances contrôlés via `allowBuilds` (esbuild autorisé, @scarf/scarf refusé) ; `.dockerignore` ajouté à chaque service ; Compose garde PostgreSQL privé, applique les migrations via un outil ponctuel et configure les rôles limités `identity_service` et `offer_service` avant d'exposer la passerelle sur le port hôte 3013 ; projet Compose nommé `groupe-2` ; validation `docker compose ... config --quiet` réussie sur le VPS avec `.env.example`, sans démarrer de conteneur ; build d'images et démarrage restent à vérifier | |
| D3 | CI backend avec GitHub Actions | Fait | workflow `.github/workflows/backend-ci.yml` exécuté avec succès sur le commit `2d7fdd3` ; run #5 vert ; auth 30 tests unitaires, offer 77 et gateway 12 ; typecheck/lint et builds locaux réussis ; tests d'intégration avec PostgreSQL non inclus à ce stade | `2d7fdd3` |
| D4 | Documentation du parcours CI/CD pour la formation | Fait | `docs/GUIDE_CI_CD_FORMATION.md` récapitule les étapes réalisées, l'adaptation du guide du formateur au groupe 2, les résultats vérifiés et les tâches restantes ; aucun secret n'est inclus | |

États possibles : À faire, En cours, À vérifier, Fait, Bloqué.

## Suivi des routes du contrat

Audit du 2026-11-28 : le contrat contenait alors 36 chemins et 43 opérations (ajout de `PATCH /auth/active-role`, `POST /auth/email/verify` et `POST /quiz-attempts`). Vérification par parseur le 2026-12-01 : **38 chemins, 45 opérations, 51 `$ref` tous résolus**. Détail champ par champ dans `docs/AUDIT_CONTRAT.md`.

| Opérations | État | Fichier |
|---|---|---|
| `POST /auth/register` (201), `POST /auth/login` (200/401/403/429), `POST /auth/logout` (204) | implémentées et testées : e2e 26/26 au vert | `auth-service/src/auth/auth.controller.ts`, `auth-service/test/app.e2e-spec.ts` |
| `GET /me` | implémentée sous `/api/v1/me`, testée (401 sans cookie, 200 avec) | `auth-service/src/auth/me.controller.ts` |
| `PATCH /auth/active-role` | implémentée, documentée et testée (200/403/422) | `auth-service/src/auth/auth.controller.ts`, `auth-service/test/app.e2e-spec.ts` |
| `POST /auth/password/forgot` (202), `POST /auth/password/reset` (204/400) | implémentées et testées (cas connu/inconnu, jeton réutilisé, jeton expiré) | `auth-service/src/auth/password-reset.service.ts`, `auth-service/test/app.e2e-spec.ts` |
| `POST /auth/email/verify` (204/400/422) | implémentée, documentée et testée (jeton réutilisé et expiré) | `auth-service/src/auth/email-verification.service.ts`, `auth-service/test/app.e2e-spec.ts` |
| `GET/POST /me/job-profiles`, `PATCH/DELETE /me/job-profiles/{id}` | implémentées et testées (rôles, 5 maximum, doublon, isolation) | `auth-service/src/auth/job-profile.service.ts`, `auth-service/test/app.e2e-spec.ts` |
| `GET/PUT /me/cv`, `GET /skills` | implémentées et testées (remplacement transactionnel, dates futures, compétences inconnues, rôles) | `auth-service/src/auth/cv.service.ts`, `auth-service/test/app.e2e-spec.ts` |
| `GET /collaborators/{user_id}/profile` | implémentée et testée (CV, titre, 404, score et candidature avec `task_id`, champs privés réservés au délégueur autorisé) | `auth-service/src/auth/public-profile.service.ts`, `auth-service/test/app.e2e-spec.ts` |
| `GET /me/offers`, `POST /offers`, `GET/PATCH /offers/{offer_id}`, `POST /offers/{offer_id}/publish` | implémentées et testées : rôles, isolation, recherche accent-insensible, statut dérivé et publication avec tâche complète | `offer-service/src/routes/offer.routes.ts`, `offer-service/src/services/offer.service.ts` |
| `POST /offers/{offer_id}/tasks`, `GET/PATCH /tasks/{task_id}`, `POST /tasks/{task_id}/publish` | 9a implémentées et testées : deadline, unicité, limite 10, compétences, publication et isolation | `offer-service/src/routes/task.routes.ts`, `offer-service/src/services/task.service.ts` |
| `POST /tasks/{task_id}/attachments`, `DELETE /tasks/{task_id}/attachments/{attachment_id}`, `GET /attachments/{attachment_id}/download-url` | 9b implémentées et testées : contenu réel, limites, suppression et lien signé 15 min | `offer-service/src/routes/attachment.routes.ts`, `offer-service/src/services/attachment.service.ts` |
| `GET/PUT /tasks/{task_id}/quiz` | 10 implémentées et testées : remplacement transactionnel, 1 à 30 questions, bonne réponse unique, verrouillage après tentative | `offer-service/src/routes/quiz.routes.ts`, `offer-service/src/services/quiz.service.ts` |
| `GET /open-tasks`, `GET /open-tasks/{task_id}` | 11 implémentées et testées : tâches publiées non expirées avec place libre, recherche, filtre compétence, pagination, `already_applied` | `offer-service/src/routes/open-task.routes.ts`, `offer-service/src/services/open-task.service.ts` |
| `POST /tasks/{task_id}/applications`, `GET /tasks/{task_id}/applications`, `DELETE /applications/{application_id}`, `POST /applications/{application_id}/accept`, `/reject`, `/retest`, `/respond` | 12 implémentées et testées : profil complet, anti-doublon, verrou de la dernière place, réponse sous 48 h, retrait et nouveau quiz | `offer-service/src/routes/application-collaborator.routes.ts`, `offer-service/src/routes/application.routes.ts` |
| `POST /quiz-attempts`, `GET /me/quiz-attempts`, `GET /quiz-attempts/{attempt_id}/current-question`, `POST /quiz-attempts/{attempt_id}/answers` | 13 implémentées et testées : minuteur serveur, score calculé en base, options sans `is_correct`, une question à la fois, expiration automatique, invitation retest et isolation | `offer-service/src/routes/quiz-attempt.routes.ts`, `offer-service/src/services/quiz-attempt.service.ts` |

## Décisions prises

- Base PostgreSQL unique, un schéma par service (identity, offer).
- Deux rôles possibles sur un même compte (table `identity.user_roles`).
- Quiz : la candidature est créée en `pending_quiz` puis passe à `submitted` à la fin du quiz.
- username généré par le serveur à l'inscription.
- `auth-service` (NestJS + class-validator) est conservé comme base ; dérogation assumée aux §4 et §5 de AGENTS.md, décision du développeur le 2026-11-24.
- Étape 5 : malgré le mot « identity-service » dans le prompt, les routes sont ajoutées dans `auth-service` pour rester cohérent avec les étapes 1 à 4 (accord du développeur le 2026-11-26).
- `profile_completed` est vrai seulement pour un collaborateur avec un CV qui a au moins une expérience et au moins une compétence ; les délégueurs renvoient false.
- Profil public : `email`/`phone_number`, `last_quiz_score` et `application_id` accessibles au délégueur autorisé via l'API interne ; `completed_tasks_count`, `recommendations_count` et `hours_worked` restent à `0` (étape 23 : aucune source fiable).
- Authentification interservices (accord du 2026-11-26) : `offer-service` envoie le cookie à `GET /api/v1/internal/session` d'`auth-service`, avec l'en-tête `x-internal-token` ; révocation immédiate, pas de JWT.
- Une seule source de contrat : `docs/taskd-api-contract.openapi.yaml` ; les 3 copies dans `auth-service/Doc/` sont supprimées.
- Une seule route de changement de rôle : `PATCH /auth/active-role` ; le frontend suit le contrat, donc les 7 alias non documentés sont supprimés.
- Le seed de développement utilise les UUID attendus par `tests/constraints_test.sql` et un mot de passe haché comme dans le service (SHA-256 puis bcrypt).
- `job_profiles_user_position_uq` est DEFERRABLE : PostgreSQL refuse `ON CONFLICT` dessus, le seed utilise donc `WHERE NOT EXISTS`.
- `POST /auth/login` renvoie explicitement 200 (`@HttpCode(200)`), comme le contrat.
- Le cookie `taskd_session` est `Secure` seulement quand `NODE_ENV=production`, sinon il resterait bloqué en HTTP local.
- `PATCH /auth/active-role` est documenté dans le contrat (34 chemins) avec les codes 200/401/403/422.
- Aucune migration n'est nécessaire pour le verrouillage : `identity.login_attempts` existe déjà dans la migration 003.
- Verrouillage : 5 échecs en 15 minutes pour un même identifiant (y compris inconnu), réponse 429 `ACCOUNT_LOCKED` avec `Retry-After` en secondes ; chaque tentative est enregistrée.
- Un compte suspendu refuse le login (403) et ses sessions déjà ouvertes sont révoquées ; les routes protégées renvoient alors 403 `ACCOUNT_SUSPENDED`.
- Pour l'étape 4, `EmailSender` est une implémentation en mémoire : aucun service mail ni dépendance ajoutée ; le jeton n'est jamais journalisé.
- Confirmation d'email : `POST /auth/email/verify` ajouté au contrat le 2026-11-26 après accord du développeur, puis implémenté avec un jeton SHA-256 valable 24 h.
- Étape 8 : les statuts `pending`/`in_progress`/`completed` sont dérivés des tâches (`assigned` = en cours, `cancelled` = clôturée) et ne sont pas stockés dans `offer.offers`.
- Étape 8 : la recherche accent-insensible est faite en TypeScript (NFD + suppression des diacritiques), car l'extension PostgreSQL `unaccent` n'est pas dans la migration 001.
- Étape 8 : `budget_warning` est calculé sans bloquer la lecture ; une publication exige au moins une tâche avec niveau et budget renseignés.
- Étape 8 : une offre d'un autre délégueur renvoyait 404 en lecture et 403 en modification ; le 2026-11-27 le développeur a choisi 404 partout, puis la règle a été appliquée.
- Étape 13 : `POST /quiz-attempts` ajouté au contrat le 2026-11-28 (36 chemins) ; effet frontend : le bouton « À passer » de « Mes tests » appelle cette route avec `application_id` pour démarrer une invitation. La tentative 1 démarre déjà avec la candidature.
- Étape 13 : une tentative expirée est soumise avec le score des réponses déjà données (les questions sans réponse comptent comme fausses) ; une invitation non démarrée et expirée est classée `expired`.
- Étape 13 : le seuil indicatif de 50 est une constante du service (`quiz-attempt.ts`) ; le score reste calculé uniquement en base.
- Étape 13 : le garde-fou de l'API interne de statistiques a été déplacé sur sa route, sinon il renvoyait 403 sur toutes les routes `/api/v1` et bloquait l'étape.
- Étape 15 : accord du développeur pour corriger les cinq écarts de l'audit, un écart par étape ; `POST /offers/{id}/publish` renvoie maintenant l'objet `Offer`.
- Étape 16 : `POST /tasks/{id}/publish` refuse un quiz existant incomplet avec `422 INVALID_TASK` et le détail `quiz/INVALID_QUIZ`.
- Étape 17 : `User.roles` est construit depuis toutes les lignes de `identity.user_roles`, pas seulement du rôle actif.
- Étape 18 : un `PATCH /me/job-profiles/{id}` sans titre vérifie la propriété et renvoie le profil inchangé.
- Étape 19 : un `PUT /me/cv` avec seulement `function` est valide et remplace les listes par des tableaux vides.
- Étape 20 : la durée totale d'un quiz est limitée à 60-3600 secondes au `PUT` et à la publication d'une tâche.
- Étape 21 : `email` et `phone_number` apparaissent dans le profil public seulement si le demandeur est délégueur et a reçu une candidature du collaborateur (`77d32c9`).
- Étape 22 : avec `task_id`, le profil public renvoie l'`application_id` et le score de la dernière tentative complétée, uniquement au délégueur propriétaire de la tâche (`919654b`).
- Étape 23 : les trois compteurs restent à `0` ; `offer.tasks.status = 'completed'` n'est jamais écrit, aucune table de recommandation ni de temps de travail n'existe.
- Étape 24 : les erreurs zod de `offer-service` produisent des détails stables (`TOO_SHORT`, `TOO_LONG`, `INVALID_FORMAT`, `UNKNOWN_FIELD`, `INVALID_VALUE`).
- Étape 25 : `PUBLIC_API_ORIGIN` fournit l'origine publique ; le lien signé est une URI absolue conforme au format `uri` du contrat.
- Étape 26 : un `PATCH /tasks/{id}` vide renvoie la tâche existante en 200, sans écriture.
- Étape 27 : `ActiveRoleDto.activeRole` est obligatoire ; la validation du DTO remplace le garde manuel du service.
- Étape 28 : le garde de rôle est placé par route ; les routes owner-only sans 403 au contrat renvoient 404 aux collaborateurs.

## Décisions réglées le 2026-11-27

- Supprimer les bases temporaires `taskd_verify` et `taskd_scripts_check` ; l'accord explicite pour les commandes `DROP` est donné, mais l'action n'est pas encore exécutée.
- Créer une migration `008` pour ajouter les statuts de tâches manquants (`in_progress`, `completed`) et une table d'avis : fait le 2026-11-27 et appliquée sur `taskd`.
- Répondre `404` partout quand une ressource appartient à un autre utilisateur, y compris `PATCH /offers/{offer_id}` et `POST /offers/{offer_id}/publish` : fait le 2026-11-27.
- Comparer les deadlines en UTC, puisque les dates échangées sont en ISO 8601 : fait le 2026-11-27.
- Autoriser un collaborateur à obtenir un `download-url` pour une tâche ouverte ou qui lui est attribuée : fait le 2026-11-27.
- Garder le stockage local `./uploads` pour la démo ; l'interface `FileStorage` reste prête pour un stockage objet futur.
- Fixer la limite d'un fichier joint à 50 Mo, avec 250 Mo et 10 fichiers par tâche : fait le 2026-11-27.
- Transmettre les statistiques et avis du délégueur à `auth-service` par une API interne dédiée, sans lecture directe du schéma `offer`.
- Exposer les coordonnées du candidat au délégueur propriétaire de la tâche par une API interne dédiée, sans les ajouter au profil public.
- Remettre une tâche au statut `published` quand un candidat sélectionné refuse, afin de libérer sa place.
- Reporter la modélisation du portfolio (US-09) et du journal d'audit à des étapes dédiées.
- Fusionner le dépôt `auth-service` dans le dépôt racine avant l'étape 13 : fait le 2026-11-27 avec `git subtree`, en conservant l'historique et une branche de secours `backup-before-auth-merge`.

## Décisions prises le 2026-11-29

- Étape 14 : exposer le score et `application_id` du candidat dans `GET /collaborators/{user_id}/profile` : fait en étape 22, le contrat les décrivait déjà.
- Étape 23 : les compteurs restent à `0` tant que leur source n'existe pas.
- Étape 30 : proposer une migration `010` pour sourcer `completed_tasks_count`, `recommendations_count` et `hours_worked` ; accord pour la proposition, création à valider séparément.
- Étape 30 : calculer la réputation du délégueur dans `GET /open-tasks/{id}` via une API interne lisant `offer.reviews`.
- Étape 30 : documenter dans le contrat la borne US-45 de durée totale du quiz (60-3600 s) ; effet à expliquer au frontend.

## Décisions prises le 2026-12-01

- Étape 23 : créer une passerelle **permanente** dans le dépôt (`backend_TaskD/gateway`, port 8080, zéro dépendance de runtime) plutôt que des `rewrites` supplémentaires dans `next.config.ts` : le contrat dit que le frontend n'appelle que la passerelle, donc la passerelle appartient au backend.
- La passerelle ne contient aucune règle métier : `gateway/src/routes.ts` est la seule table chemin → service, dérivée des 38 chemins du contrat.
- La passerelle temporaire de l'étape BX (`Temp\opencode\taskd-gateway.mjs`, PID 23612) a été arrêtée le 2026-12-01 : elle occupait le 8080 et masquait les réponses du nouveau service.
- `gateway` n'a pas de `.env.example` : elle n'a aucun secret, ses trois variables sont documentées dans son README avec leur valeur par défaut.

## Décisions prises le 2026-12-02

- **Back-office administrateur (US-50 à US-56)** : on livre **sans**. Il n'est ni dans le contrat ni dans le backend ; à documenter comme limite connue de cette livraison.
- **Emails** : on livre avec `InMemoryEmailSender` (envoi en mémoire) ; l'envoi réel (SMTP/Resend) est à brancher en production, hors périmètre.
- **CSRF** : on livre **sans** protection CSRF et on le note comme limite connue — le cookie `SameSite=Lax` déjà en place bloque les requêtes POST cross-site.
- **Base de données** : nettoyage effectué le 2026-12-02 (accord explicite) — 473 comptes de test supprimés, plus l'offre « Offre test interface » de `copilot.test` ; il ne reste que les 3 comptes de démo et leur contenu (1 offre, 2 tâches, 1 candidature).
- **Branche `backup-before-auth-merge`** : on la garde (filet de sécurité).
- **`tasd_frontend/`** : on le laisse non suivi par git (périmètre du binôme).

## Problèmes connus

- La migration 007 affiche un NOTICE anodin : `constraint "users_active_role_valid" ... does not exist, skipping`.
- `auth-service` n'a plus de dépôt Git imbriqué ; la branche `backup-before-auth-merge` et le clone nu temporaire servent de secours jusqu'à la vérification finale.
- Pas de CSRF (décidé le 2026-12-02 : on livre ainsi, le cookie `SameSite=Lax` bloque les POST cross-site).
- Il n'existe pas encore de route administrateur pour suspendre un compte : la méthode `UsersRepository.suspend` est utilisée seulement par les tests (décidé le 2026-12-02 : on livre sans le back-office US-50 à US-56).
- Aucun envoi d'email réel : `InMemoryEmailSender` conserve les liens en mémoire, donc ils sont perdus au redémarrage du service (décidé le 2026-12-02 : on livre ainsi, l'envoi réel est à brancher en production).
- Docker Desktop s'est arrêté **quatre fois** les 2026-12-01/02 : quand le moteur tombe, l'API répond 500 partout. Remède : relancer Docker Desktop, puis `docker start taskd-db` (le service auth récupère tout seul). C'est le risque n°1 le jour de la démo.
- Une méthode HTTP inconnue sur une route existante (405) répond encore 500 : le contrat ne définit pas ce cas, aucune route du front ne l'envoie.
- Docker Desktop était arrêté pendant les étapes 6 et 7 ; le conteneur a été redémarré en étape W et les e2e ont été relancés avec succès en étape X (26/26).
- Le secret `INTERNAL_SERVICE_TOKEN` doit être renseigné à la main dans les deux services ; sans lui, la route interne refuse tous les appels.
- Étape 8 : une requête `SELECT DISTINCT ... ORDER BY lower(s.name)` a causé un 500 ; la requête des compétences trie maintenant sur `lower(s.name)` sélectionné explicitement.
- Étape 8 : les statuts de tâches du contrat sont stockables depuis la migration `008`; le code et le contrat ne les utilisent pas encore tous.
- Étape 9a : la publication ne vérifiait pas la validité d'un quiz existant ; l'étape 16 ajoute le contrôle `quiz/INVALID_QUIZ`.
- Étape 9a : la limite de 10 tâches est vérifiée dans le service ; le garde-fou SQL de la migration 004 reste la sécurité finale.
- Étape 9b : fichier et ligne de base ne partagent pas de transaction ; un échec SQL déclenche maintenant la suppression du fichier pour éviter un orphelin.
- Étape 9b : le lien signé était une URL relative ; l'étape 25 la rend absolue avec `PUBLIC_API_ORIGIN` (par défaut `http://localhost:8080`).
- Étape 10 : le verrouillage est vérifié dans la transaction de remplacement ; une candidature créée en dehors de ce service reste la responsabilité de l’étape 12.
- Étape 13 : la suite complète a d'abord échoué par trois timeouts/403 sous charge juste après le redémarrage de Docker, puis est passée au vert au second lancer (90/90).
- Étape 13 : le garde-fou de l'API interne de statistiques a été déplacé sur sa route pour débloquer l'étape ; les changements depuis l'étape 15 sont chacun dans un commit dédié.
- Étape 14 : `docs/explication-identity-service.md` manquait (annoncé à l'étape 6) ; il a été créé pendant la finalisation.
- Étape 14 : Docker Desktop s'est éteint pendant la relecture ; le conteneur a été redémarré et les 90 tests offer sont repassés au vert.
- Étape 14 : huit écarts contractuels avaient été relevés ; les écarts de publication d'offre, de quiz à la publication, de rôles, de `PATCH` profil métier, de `PUT /me/cv`, de durée du quiz, de coordonnées, de score et d'`application_id` sont corrigés en étapes 15 à 22 ; les étapes 23 à 28 traitent les compteurs non sourçables, les détails de validation, l'URL absolue, le patch vide, `activeRole` et les gardes de rôle.
- Étape 14 : `pnpm run lint` dans `auth-service` passe avec 22 avertissements (variables inutilisées, spread de classe, méthodes non liées dans les tests) ; aucun n'empêche le build.

## Journal

- 2026-11-24 — Étape A — doublons supprimés dans `auth-service` (contrat, scaffolding, hachage, alias de rôle, constantes d'erreur) ; `pnpm build` et `pnpm test` au vert.
- 2026-11-24 — Étape B — seed, README DB et test e2e restaurés ; seed idempotent, 12 contraintes OK, e2e 8/8, build/typecheck/unitaires au vert.
- 2026-11-24 — Étape B (suite) — correction du seed (contrainte DEFERRABLE) et du code 200 de `/auth/login` ; découverte des scripts `psql` inertes.
- 2026-11-24 — Étape C — scripts `psql` corrigés et rejoués sur `taskd_scripts_check` : 7 migrations, seed idempotent, 12 contraintes OK.
- 2026-11-25 — Étape D — cookie `Secure` limité à la production ; typecheck, build, unitaires et e2e 8/8 au vert.
- 2026-11-25 — Étape E — `/me` déplacé vers `/api/v1/me` dans un contrôleur dédié ; typecheck, build, unitaires et e2e 8/8 au vert.
- 2026-11-25 — Étape F — `PATCH /auth/active-role` ajouté au contrat ; YAML validé (34 chemins, `$ref` résolu).
- 2026-11-25 — Étape G — 2 tests e2e du changement de rôle (succès, 403, 422) ; typecheck, build, unitaires et e2e 10/10 au vert après redémarrage de Docker.
- 2026-11-25 — Étape H (audit) — `identity.login_attempts` existe déjà (migration 003) : aucune migration 008 à proposer pour le verrouillage.
- 2026-11-25 — Étape I — verrouillage 5 échecs/15 min implémenté avec `Retry-After` ; typecheck, build, unitaires et e2e 11/11 au vert.
- 2026-11-25 — Étape J — 3 tests unitaires du service de connexion (succès, échec, 429 avec `Retry-After`) ; 4 tests unitaires au total, e2e 11/11.
- 2026-11-25 — Étape K — suspension d'un compte : sessions révoquées, garde 403 sur les routes protégées ; 5 tests unitaires et 12 e2e au vert.
- 2026-11-25 — Étape L (audit) — étape 4 : routes forgot/reset et tables de jetons déjà définies ; aucun `EmailSender` n'existe dans le code.
- 2026-11-25 — Étape M — mot de passe oublié/réinitialisation implémenté (option mémoire) ; typecheck, build, 5 unitaires et 15 e2e au vert.
- 2026-11-25 — Étape N (proposition) — texte de `POST /auth/email/verify` proposé pour le contrat ; en attente de l'accord du développeur.
- 2026-11-26 — Étape O — accord reçu, `POST /auth/email/verify` ajouté au contrat (35 chemins) ; backend et tests non implémentés.
- 2026-11-26 — Étape P — confirmation d'email implémentée : jeton 24 h créé à l'inscription, route 204/400/422, 2 tests e2e ; typecheck, build, 5 unitaires et 17 e2e au vert.
- 2026-11-26 — Étape Q (sous-partie 5a) — profils métier implémentés dans auth-service : rôles, limite 5, doublons insensibles à la casse, isolation et rangs continus ; typecheck, build, 5 unitaires et 20 e2e au vert.
- 2026-11-26 — Étape R (sous-partie 5b) — CV et compétences implémentés : remplacement en transaction, dates AAAA-MM vérifiées, `GET /skills` et `profile_completed` corrigé ; typecheck, build, 5 unitaires et 23 e2e au vert.
- 2026-11-26 — Étape S (sous-partie 5c) — profil public implémenté avec titre, CV, 404 et champs `task_id` neutres ; coordonnées absentes et statistiques offer par défaut ; typecheck, build, 5 unitaires et 25 e2e au vert.
- 2026-11-26 — Étape T — 13 tests unitaires ajoutés pour profils métier, CV et profil public (18 au total) et README `auth-service` mis à jour ; typecheck, build et lint au vert, e2e non relancé car Docker est éteint.
- 2026-11-26 — Étape U — décision retenue : validation interne du cookie ; `GET /internal/session` ajoutée dans auth-service et socle Express/zod offer-service créé avec requireAuth, requireRole, validation et /health ; auth 20 unitaires et offer 9 tests au vert, e2e auth non relancé (Docker éteint).
- 2026-11-26 — Étape V — routes offres implémentées dans offer-service : création, liste filtrée/paginée, lecture, mise à jour et publication avec tâche complète ; typecheck/build OK, 15 tests unitaires au vert, intégration bloquée par PostgreSQL absent.
- 2026-11-26 — Étape W — conteneur `taskd-db` redémarré, bug SQL `SELECT DISTINCT` corrigé, 6 tests d'intégration au vert ; typecheck, 15 unitaires et build OK.
- 2026-11-26 — Étape X — e2e `auth-service` relancés avec PostgreSQL et `INTERNAL_SERVICE_TOKEN` : 26 tests au vert, dont la session interne.
- 2026-11-27 — Étape Y (9a) — routes tâches de base implémentées : création, lecture, PATCH partiel et publication ; typecheck/build OK, 21 unitaires et 8 intégration au vert.
- 2026-11-27 — Étape Z (9b) — pièces jointes implémentées avec `multer`, détection MIME par contenu, `FileStorage` local et lien signé 15 min ; typecheck/build OK, 28 unitaires et 10 intégration au vert.
- 2026-11-27 — Étape AA (10) — quiz du délégueur implémenté avec remplacement transactionnel, bonnes réponses visibles au propriétaire et verrouillage `QUIZ_LOCKED` ; typecheck/build OK, 31 unitaires et 13 intégration au vert.
- 2026-11-27 — Commits créés : `d67b672` dans `auth-service`, puis `d6119df`, `9f6c789` et `eacc766` dans le dépôt racine.
- 2026-11-27 — Étape AB (11) — catalogue des tâches ouvertes implémenté pour les collaborateurs ; typecheck/build OK, 33 unitaires et 16 intégration au vert.
- 2026-11-27 — Commit `96386ea` : quiz du délégueur.
- 2026-11-27 — Commit `f77a105` : catalogue des tâches ouvertes.
- 2026-11-27 — Étape AC (12) — candidatures et sélection implémentées : création avec quiz, anti-doublon, profil complet, liste délégueur, retrait, rejet, réponse sous 48 h, nouveau quiz et verrou transactionnel de la dernière place ; typecheck/build OK, 40 unitaires et 20 intégration au vert, e2e auth 26/26.
- 2026-11-27 — Commits `d513d2a` dans `auth-service` et `fb6f010` dans le dépôt racine.
- 2026-11-27 — Étape AD — toutes les décisions en attente ont été réglées avec le développeur et enregistrées ; aucune décision bloquante ne reste avant l'étape 13.
- 2026-11-27 — Étape AE — fusion de `auth-service` dans le dépôt racine avec `git subtree` : historique conservé, gitlink supprimé, dépendances réinstallées ; typecheck/build et tests des deux services au vert.
- 2026-11-27 — Étape AF — migration `008` appliquée sur `taskd` : huit statuts de tâches et table `offer.reviews` avec indices et garde-fous ; 14 tests de contraintes au vert.
- 2026-11-27 — Étape AG — `404` appliqué partout pour les ressources d'un autre utilisateur ; le contrat documente ces `404`, les 403 restent réservés aux refus de rôle ou de règle métier ; typecheck/build OK, 40 unitaires et 21 intégration au vert.
- 2026-11-27 — Étape AH — deadlines comparées en UTC (minuit UTC du lendemain) et contrat précisé ; typecheck/build OK, 45 unitaires et 21 intégration au vert.
- 2026-11-27 — Étape AI — `download-url` ouvert au délégueur propriétaire et au collaborateur sur tâche ouverte ou attribuée ; typecheck/build OK, 49 unitaires et 24 intégration au vert.
- 2026-11-27 — Étape AJ — limite portée à 50 Mo par fichier et 250 Mo par tâche ; migration `009` appliquée sur `taskd`, 16 tests SQL, 50 unitaires et 24 intégration au vert ; typecheck/build OK.
- 2026-11-28 — Étape AK (13) — quiz du candidat implémenté dans `offer-service` : démarrage d'invitation, question courante sans bonne réponse, réponses ordonnées, score serveur, expiration automatique et passage de `pending_quiz` à `submitted` ; `POST /quiz-attempts` ajouté au contrat ; garde-fou interne corrigé ; typecheck/build OK, 59 unitaires et 31 intégration au vert.
- 2026-11-28 — Étape AL (14) — relecture finale : audit des 43 opérations dans `docs/AUDIT_CONTRAT.md`, création de `docs/explication-identity-service.md`, `docs/explication-offer-service.md` et `docs/FICHE_ORAL.md`, README des deux services mis à jour, `.env.example` et `.gitignore` renforcés ; auth 24 unitaires + 26 e2e + build OK et lint avec 22 avertissements, offer 90 tests + typecheck + build OK après redémarrage de Docker.
- 2026-11-28 — Étape AM (15) — `POST /offers/{id}/publish` renvoie l'objet `Offer` au lieu de `'Published'` ; test d'intégration adapté, typecheck OK et 4 tests des offres au vert ; audit, README offer et mémoire mis à jour.
- 2026-11-28 — Étape AN (16) — publication d'une tâche protégée contre un quiz incomplet : `QuizRepository.isValid` compte questions/options/bonnes réponses, `TaskService` ajoute `quiz/INVALID_QUIZ` ; typecheck OK, 9 unitaires et 3 intégration des tâches au vert.
- 2026-11-28 — Étape AO (17) — `UserRow.roles` est rempli par `array_agg` et `publicUser` ne limite plus aux rôles actifs ; e2e auth vérifie `['collaborator', 'delegator']` après ajout du second rôle.
- 2026-11-29 — Étape AP (18) — `UpdateJobProfileDto.title` devient optionnel ; le service renvoie le profil existant si le corps est vide ; build OK, 24 unitaires et 26 e2e au vert après redémarrage de Docker Desktop et du conteneur `taskd-db`.
- 2026-11-29 — Étape AQ (19) — `SaveCvDto` n'impose plus expériences ni compétences ; `CvService` et `CvRepository` utilisent des listes vides ; build OK, 24 unitaires et 27 e2e au vert.
- 2026-11-29 — Étape AR (20) — constantes `MIN/MAX_QUIZ_TOTAL_SECONDS`, `superRefine` zod et `QuizRepository.isValid` bornent la durée totale à 60-3600 s ; typecheck OK, 93 tests offer au vert.
- 2026-11-29 — Étape AS (21) — route interne `GET /internal/collaborators/:user_id/contact` et `OfferContactClient` : coordonnées ajoutées au profil public seulement pour un délégueur ayant reçu une candidature ; offer 96 tests, auth 25 unitaires et 27 e2e au vert.
- 2026-11-29 — Étape AT (22) — la route interne accepte `task_id`, lit la candidature et le score de la dernière tentative complétée ; le profil public renvoie `application_id` et `last_quiz_score` au délégueur propriétaire ; typecheck/build OK, 96 tests offer, 26 unitaires et 27 e2e auth au vert.
- 2026-11-29 — Étape AU (23) — choix de garder les trois compteurs du profil public à `0` et de documenter l'absence de source fiable, sans migration ni calcul trompeur.
- 2026-11-29 — Étape AV (24) — `validation-details.ts` convertit les erreurs zod en détails stables ; format, longueur, champ inconnu et règle métier sont distingués, typecheck et 98 tests offer au vert.
- 2026-11-29 — Étape AW (25) — `PUBLIC_API_ORIGIN` ajouté ; `download-url` renvoie une URI absolue, tests unitaires et intégration adaptés, typecheck et 98 tests offer au vert.
- 2026-11-29 — Étape AX (26) — `PATCH /tasks/{id}` accepte un corps vide et renvoie la tâche inchangée ; typecheck et 99 tests offer au vert.
- 2026-11-29 — Étape AY (27) — `activeRole` est validé comme champ obligatoire par le DTO ; build, 26 unitaires et 27 e2e auth au vert.
- 2026-11-29 — Étape AZ (28) — `requireRoleOrNotFound` remplace le garde global sur les routes owner-only sans 403 documenté ; test d'intégration ajouté, typecheck et 100 tests offer au vert.
- 2026-11-29 — Étape BA (29) — relecture finale des documents : audit à jour, phrases historiques corrigées, fiche d'oral rafraîchie.
- 2026-11-29 — Étape BB (30) — décisions enregistrées : migration `010` à proposer, réputation via API interne, borne US-45 à ajouter au contrat.
- 2026-11-29 — Étape BC (31) — migration `010_profile_counters.sql` créée, non appliquée ; documentation et journal mis à jour.
- 2026-11-29 — Étape BD (32) — migration `010` appliquée sur `taskd` : colonne `completed_at`, tables `work_sessions` et `recommendations` vérifiées dans `information_schema`.
- 2026-11-29 — Étape BE (33) — `ProfileCounterRepository` ajouté dans `offer-service`, avec test unitaire du paramètre SQL et des valeurs nulles.
- 2026-11-29 — Étape BF (34) — `ProfileCounterService` et type `ProfileCounters` ajoutés, avec test unitaire de délégation au repository.
- 2026-11-29 — Étape BG (35) — route interne `/internal/collaborators/:user_id/counters` protégée par jeton de service, avec test d'intégration.
- 2026-11-29 — Étape BH (36) — `OfferCounterClient` ajouté dans `auth-service`, avec tests unitaires du jeton, des réponses invalides et de la configuration absente.
- 2026-11-29 — Étape BI (37) — profil public alimenté par les compteurs de `offer-service`, client enregistré dans `AuthModule`, test unitaire ajouté.
- 2026-11-29 — Étape BJ (38) — détail d'une tâche ouverte alimenté par les avis du délégueur, avec tests unitaire et d'intégration.
- 2026-11-29 — Étape BK (39) — contrat mis à jour pour la borne US-45 sur la durée totale du quiz ; docs d'audit et d'oral corrigées.
- 2026-11-29 — Étape BL (40) — décision de clôture documentée : `PATCH /tasks/{task_id}` accepte `status: completed`, sans nouvelle route.
- 2026-11-29 — Étape BM (41) — clôture implémentée : schéma strict, repository idempotent, service et tests unitaire/d'intégration.
- 2026-11-29 — Étape BN (42) — décision d'alimentation documentée : délégueur propriétaire, tâche `completed`, candidature `accepted`, deux routes POST dédiées.
- 2026-11-29 — Étape BO (43) — repository et service de session de travail ajoutés, avec tests unitaires des règles de clôture, candidature, propriété et doublon.
- 2026-11-29 — Étape BP (44) — route `POST /tasks/:task_id/work-sessions` exposée, avec tests d'intégration 201/403/404/409/422.
- 2026-11-29 — Étape BQ (45) — repository et service de recommandation ajoutés, avec tests unitaires des règles de clôture, candidature, propriété et doublon.
- 2026-11-29 — Étape BR (46) — route `POST /tasks/:task_id/recommendations` exposée, avec tests d'intégration 201/403/404/409/422.
- 2026-11-29 — Étape BS (47) — audit et fiche orale clos ; vérification complète des deux services réussie.
- 2026-11-29 — Étape BT (48) — note de livraison frontend créée dans `docs/HANDOFF_FRONTEND.md`.
- 2026-11-30 — Étape BU (49) — cause du démarrage auth-service identifiée : aucun `.env` présent et aucun chargeur d'environnement NestJS configuré ; `@nestjs/config` ajouté, le chargement du `.env` activé et le README ajusté. Build et 30 tests unitaires passent ; avec un `.env` temporaire issu du modèle, l'application lit `DATABASE_URL` et échoue ensuite sur `ECONNREFUSED` car PostgreSQL/Docker n'est pas disponible ici.
- 2026-11-30 — Étape BV (50) — Docker Desktop et `taskd-db` démarrés ; `.env.taskD` reconnu comme fallback local et `.env` conservé comme fichier standard prioritaire. Build OK, 30 unitaires et 27 e2e auth au vert, endpoint `/docs-json` HTTP 200 sur le port 3001.
- 2026-11-30 — Étape BW (51) — compatibilité partielle frontend vérifiée : contrats register/login/me/logout concordants et parcours UI register/login/logout réussi ; `GET /me/offers` échoue car le frontend est dirigé vers auth-service au lieu de offer-service. `npm run build`, `npm run lint`, auth e2e 27/27 et offer typecheck réussis. Pas de passerelle locale trouvée ; le frontend n'a pas été modifié.
- 2026-11-30 — Étape BX (52) — avec accord explicite, passerelle HTTP temporaire en mémoire sur 8080, sans fichier ni changement frontend ; tests navigateur via elle : register/login, GET /me, création d'offre, tâche, compétences, publication, liste des offres, catalogue et détail des tâches. Deux comptes synthétiques, une offre et une tâche de test restent dans la base locale. La passerelle temporaire n'est pas une solution permanente.
- 2026-11-30 — Étape BY (53) — investigation du logout : depuis le menu frontend, `POST /auth/logout` renvoie 204 et le `GET /me` suivant renvoie 401 ; le 500 initial n'a pas été reproduit sur l'auth-service direct. Un 500 distinct a été observé pour `/me` via le rewrite Next.js vers la passerelle temporaire (`socket hang up`) ; aucun code applicatif n'a été changé.

- 2026-12-01 — Étape BZ (54) — démarrage du projet : conteneur `taskd-db` healthy, `auth-service` (3001) et `offer-service` (3002) déjà lancés et répondants (`/docs-json` 200, `/health` 200) ; `offer-service/.env` créé depuis `.env.example` avec le `INTERNAL_SERVICE_TOKEN` de `auth-service/.env.taskD`, un `FILE_SIGNING_SECRET` généré et `PUBLIC_API_ORIGIN=http://localhost:3002`. Parcours complet vérifié : `register` 201 → `login` 200 → `GET /me` 200 ; `offer-service` répond 403 sur `GET /me/offers` pour un collaborateur (preuve que la validation du cookie interservice fonctionne). Compte de test créé : `demarrage-1796122538412@example.com`. Écart constaté : les comptes de démonstration `kofi`/`awa`/`yao` ne se connectent pas (hash bcrypt du mot de passe brut du 2026-11-23, antérieur à la règle SHA-256 ; le seed les saute avec `ON CONFLICT DO NOTHING`).
- 2026-12-01 — Étape BZ (54, suite) — réparation des comptes de démonstration : `kofi`, `awa` et `yao` avaient un hash bcrypt du mot de passe brut (2026-11-23, avant la règle SHA-256) et `active_role` NULL, le seed les sautant avec `ON CONFLICT DO NOTHING` ; hash recalculé (`SHA-256 puis bcrypt`, sel `bf` cost 12) et `active_role` aligné sur le seed par une seule requête `UPDATE` sur 3 lignes. Vérifié par l'API : les trois logins renvoient 200 avec les bons `roles`, et `GET /me/offers` via `offer-service` renvoie 200 pour `kofi`.

- 2026-12-01 — Étape BZ (54, suite) — vérification complète après démarrage : `auth-service` → `pnpm build` OK, 30 tests unitaires OK, `pnpm test:e2e` 27/27 OK, `pnpm run lint` exit 0 avec les 22 avertissements connus ; `offer-service` → `pnpm typecheck` OK et 125 tests (unitaires + intégration) OK. Aucun code modifié.
- 2026-12-01 — Étape BZ (54, suite) — déménagement commité en trois commits : `e996700` (209 déplacements auth/offer vers `backend_TaskD/`, dont restauration de `auth-service/.env.example` perdu pendant le déménagement), `c5047e8` (chargement du `.env` étape BU, jamais commité : `@nestjs/config`, `app.module`, `database.service`, README, lock), `f916caf` (docs vers `backend_TaskD/docs/` + journal). Restent non suivis : `node_modules/` (aucun `.gitignore` racine) et `tasd_frontend/` (périmètre du binôme).
- 2026-12-01 — Étape BZ (54, suite) — le contrat `taskd-api-contract.openapi.yaml` contenait une erreur d'indentation sur `PUT /tasks/{task_id}/quiz` (`description:` à 7 espaces au lieu de 6), déjà corrigée dans l'arbre de travail avant cette session et commitée avec les docs.
- 2026-12-01 — Étape BZ (54, suite) — passerelle permanente créée : `backend_TaskD/gateway/` (`package.json`, `tsconfig.json`, `.gitignore`, `README.md`, `src/routes.ts`, `src/server.ts`). `pnpm typecheck` et `pnpm build` exit 0 ; démarrée sur 8080 après arrêt de la passerelle temporaire ; testée : `/health` 200, login 200, `GET /me` 200, `GET /me/offers` 200 (l'étape 23 est débloquée), `GET /skills` 200, `GET /offers/{id}` 200, chemin inconnu → 404 `NOT_FOUND` au format du contrat ; les 38 chemins du contrat routés sans trou (13 vers auth, 25 vers offer). Commit `2e774e5`.
- 2026-12-01 — Étape BZ (54, suite) — test navigateur de bout en bout via la nouvelle passerelle : `localhost:3000` (frontend déjà lancé) → connexion `kofi@example.com` → redirection sur `/dashboard/offers` avec `GET /api/v1/me/offers` en **200** (l'appel qui échouait à l'étape 23), zéro erreur console ; `/profile` affiche « réservé aux collaborateurs » pour un compte délégueur, sans erreur. `.gitignore` racine ajouté (`node_modules/` uniquement) : le reste du dépôt est propre.
- 2026-12-01 — Étape BZ (54, suite) — plan de livraison en 8 points lancé à la demande (« tout faire avant la livraison »). Point 1 : les bases temporaires `taskd_verify` et `taskd_scripts_check` ont été supprimées (accord donné), il ne reste que `taskd`. Point 2 : tests automatisés de la passerelle (`gateway/tests/routes.spec.ts`, 8 tests, 38 chemins routés) ; dépendance ajoutée : `vitest` (même version que les deux services) ; `"pnpm": {"onlyBuiltDependencies": ["esbuild"]}` ajouté pour que `pnpm install` sorte 0.
- 2026-12-01 — Étape BZ (54, suite) — point 3 : inscription devenue atomique — la session est créée dans la même transaction que l'utilisateur et le jeton de confirmation (`auth.service.ts`), donc un échec n'enregistre rien du tout. Point 4 : les e2e nettoient leurs comptes (`emailsToCleanup` + `DELETE` en `afterAll`) — vérifié : 27/27 e2e et le nombre d'utilisateurs reste stable à 476. Point 5 : le YAML du contrat validé par un parseur (`npx yaml valid`, exit 0) et tous les `$ref` résolus — **38 chemins, 45 opérations, 51 refs, 0 cassée**.
- 2026-12-02 — Étape BZ (54, suite) — redémarrage complet après arrêt de la machine : Docker Desktop est tombé **deux fois** (relancé à chaque fois, `taskd-db` healthy, seule base `taskd`), `auth-service`, `offer-service` et la passerelle relancés, frontend relancé. `offer-service` ne redémarrait pas : **rien ne lisait son `.env`** alors que le README promet « copier `.env.example` puis `pnpm dev` » — `process.loadEnvFile('.env')` ajouté au début de `src/config/env.ts` (Node le fait sans dépendance ; les variables déjà présentes restent prioritaires, donc les tests ne sont pas perturbés — vérifié).
- 2026-12-02 — Étape BZ (54, suite) — **bug de la passerelle trouvé et corrigé** : Windows PowerShell envoie l'en-tête `Expect: 100-continue`, la passerelle le transmettait à `fetch` qui le refuse (`expect header not supported`) → 502 `UPSTREAM_UNAVAILABLE` sur **tout POST** venant de PowerShell/curl avec cet en-tête (le navigateur ne l'envoie pas, d'où le test navigateur d'hier sans erreur). Correction dans `gateway/src/server.ts` : `expect` ajouté aux en-têtes non transmis (il décrit la connexion client → passerelle), et la cause réseau (`error.cause`) est maintenant journalisée — sans elle, « fetch failed » ne disait rien. Vérifié : 10 logins sur 10 via 8080, puis chaîne complète `login → /me → /me/offers → /skills → /open-tasks` en **200** avec `awa` (collaboratrice) ; `open-tasks` renvoie bien **403** pour `kofi` (délégueur) : comportement voulu, route réservée aux collaborateurs. Gateway : typecheck + 16 tests + build OK.
- 2026-12-02 — Étape BZ (54, suite) — fiabilisation après le bug `Expect` : logique d'en-têtes extraite dans `gateway/src/proxy-headers.ts` (un fichier qui démarre un serveur ne peut pas être testé sans ouvrir un port) + 4 tests unitaires dans `tests/proxy-headers.spec.ts` qui verrouillent la correction (20 tests gateway au total, typecheck + build OK).
- 2026-12-02 — Étape BZ (54, suite) — deux défauts de diagnostic et de contrat corrigés dans `auth-service` : (1) le filtre `ProblemDetailsFilter` ne journalisait **pas** la cause des 500 — impossible de diagnostiquer l'incident base arrêtée ; un `console.error` avec la stack part maintenant dans les journaux du serveur (jamais dans la réponse). (2) Une **route inconnue renvoyait 500** au lieu de `404 NOT_FOUND` : `NotFoundException` du framework n'était pas mappée (les 404 métier, eux, passent par `ProblemException` et étaient corrects) — branches `404/403/409` ajoutées avec les codes du contrat. Test e2e ajouté. Vérifié : build 0, 30 unitaires, **28/28 e2e**, lint 0, comptes stables à 476 ; test en direct : route inconnue → `404 NOT_FOUND` avec `correlation_id`.
- 2026-12-02 — Étape BZ (54, suite) — **nettoyage de la base** (accord explicite reçu, voir « Décisions prises le 2026-12-02 ») : dans une transaction, suppression de l'offre « Offre test interface » (propriétaire `copilot.test`) puis des **473 comptes de test** ; il ne reste que `kofi`, `awa` et `yao` avec 1 offre, 2 tâches et 1 candidature. Vérifié après : les trois logins renvoient 200 avec les bons rôles, `kofi` a toujours son offre. Docker Desktop est tombé une **troisième fois** pendant l'opération (relancé, `taskd-db` healthy).
- 2026-12-02 — Étape BZ (54, suite) — **comptage de tests du gateway corrigé** : sans `vitest.config.ts`, vitest exécutait aussi les fichiers compilés de `dist/` et **chaque test tournait deux fois** (les totaux 16/20/24 étaient gonflés). Ajout de `gateway/vitest.config.ts` (limite à `tests/**/*.spec.ts`) et de `gateway/tsconfig.build.json` (le build n'écrit plus les tests dans `dist/`). Vrai total gateway : **12 tests** (8 routage + 4 en-têtes), typecheck + build 0. Vérifié aussi : auth et offer n'avaient pas ce défaut (0 spec dans leur `dist/`).
- 2026-12-02 — Étape BZ (54, suite) — **vérification finale de livraison** : offer typecheck 0 + **125 tests** ; gateway typecheck 0 + **12 tests** + build 0 ; auth build 0 + **30 unitaires** + **28 e2e** + lint 0 (22 avertissements connus) ; YAML du contrat validé (38 chemins / 45 opérations) ; base à **3 comptes** (les e2e se nettoient, le compteur revient à 3 après chaque suite).
- 2026-12-02 — Étape BZ (54, suite) — **incident de redémarrage pendant la vérification** : mon `pnpm build` d'auth a réécrit `dist/` pendant que le watch Nest tournait depuis ce même dossier → `Cannot find module 'dist\main'`, service arrêté. Puis Docker Desktop est tombé une **quatrième fois** au relancement (base indisponible au démarrage d'auth → `ECONNREFUSED :5432`). Résolu : Docker relancé (`taskd-db` healthy), watch redémarré à neuf. **Leçon : ne pas builder un service pendant que son watch tourne.** Vérification finale en direct : login 200, `/me` 200, `/me/offers` 200, route inconnue 404, les 4 ports (3000/3001/3002/8080) actifs, passerelle `health ok`.

## Parcours de compréhension du backend

- 2026-12-07 — Guide d'ensemble ajouté dans `docs/guide-complet-backend.md` : architecture, TypeScript, bibliothèques, algorithmes, inventaire des 197 fichiers TypeScript/JavaScript et catalogue des principales fonctions par rôle. Aucun code applicatif ni schéma SQL modifié.

- 2026-12-02 — Parcours de compréhension : commencer par expliquer l'arborescence et le rôle des dossiers/fichiers, avant toute lecture de code ; ensuite seulement, avancer fichier par fichier et expliquer les fonctions. La première explication de `main.ts` a précédé cette étape d'orientation.

- 2026-11-30 — Leçon 1 : carte générale du backend et démarrage des services. `auth-service` utilise NestJS et écoute sur le port 3001 ; `offer-service` utilise Express et son port vient de `PORT`. Aucun code applicatif n'a été modifié.
