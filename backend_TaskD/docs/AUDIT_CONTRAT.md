# Audit contrat ↔ code — TaskD

Date initiale : 2026-11-28 ; relecture finale : 2026-11-29. Périmètre : `auth-service`, `offer-service`, `docs/taskd-api-contract.openapi.yaml`.
L'audit a servi à préparer les corrections des étapes 15 à 28. Les trois points initiaux sont clos : compteurs sourcés, réputation calculée et bornes de durée du quiz documentées.

Légende : **OK** = conforme ; **Partiel** = fonctionne mais un détail diffère ; **Écart** = le contrat et le code disent autre chose.

## Tableau des 45 opérations

| Opération du contrat | Verdict | Détail |
|---|---|---|
| `POST /auth/register` | Corrigé en étape 17 | `roles` reflète toutes les lignes de `user_roles`, y compris un second rôle ajouté ensuite. |
| `POST /auth/login` | OK | 200, 401, 403, 429 et `Retry-After` conformes. |
| `POST /auth/logout` | OK | 204 et cookie effacé. |
| `PATCH /auth/active-role` | Corrigé en étape 27 | `activeRole` est obligatoire dans le DTO ; 200, 403 `ROLE_NOT_OWNED`, 422 si champ absent. |
| `POST /auth/password/forgot` | OK | Toujours 202. |
| `POST /auth/password/reset` | OK | 204, jeton à usage unique, sessions révoquées. |
| `POST /auth/email/verify` | OK | 204, jeton expiré ou utilisé → 400. |
| `GET /me` | OK | `User` complet ; 403 `ACCOUNT_SUSPENDED` ajouté. |
| `GET /me/job-profiles` | OK | Rôle collaborateur vérifié. |
| `POST /me/job-profiles` | OK | 5 maximum, doublon insensible à la casse → 409. |
| `PATCH /me/job-profiles/{id}` | Corrigé en étape 18 | `title` est optionnel ; `{}` renvoie 200 avec le profil inchangé. |
| `DELETE /me/job-profiles/{id}` | OK | 404 si absent ou appartenant à un autre. |
| `GET /me/cv` | OK | CV vide si rien n'est enregistré. |
| `PUT /me/cv` | Corrigé en étape 19 | Seule `function` est obligatoire ; une liste absente remplace les anciennes données par une liste vide. |
| `GET /collaborators/{user_id}/profile` | Corrigé en étapes 31-37 | Coordonnées, score et `application_id` renvoyés au délégueur autorisé ; les trois compteurs sont calculés depuis la base et transmis par API interne. |
| `GET /skills` | Partiel | Recherche `ILIKE`, mais limite 50 silencieuse et aucun contrôle de `q`. |
| `GET /me/offers` | OK | Tri, recherche accent-insensible, filtre `status`, pagination 5. |
| `POST /offers` | OK | 201, statut `draft` dérivé. |
| `GET /offers/{offer_id}` | Partiel | Ressource d'autrui → 404 (choix documenté) au lieu du 403 aussi prévu. |
| `PATCH /offers/{offer_id}` | Partiel | Même choix 404 ; champs inconnus refusés. |
| `POST /offers/{offer_id}/publish` | Corrigé en étape 15 | Le contrôleur répond maintenant l'objet `Offer` construit par le service. |
| `POST /offers/{offer_id}/tasks` | OK | 201, 409 `TASK_NAME_EXISTS` / `TOO_MANY_TASKS`. |
| `GET /tasks/{task_id}` | OK | Tâche complète avec compétences et pièces jointes. |
| `PATCH /tasks/{task_id}` | Corrigé en étapes 26 et 41 | Corps vide accepté ; `status: completed` clôture la tâche et remplit `completed_at` de façon idempotente. |
| `POST /tasks/{task_id}/publish` | Corrigé en étape 16 | Un quiz existant est vérifié avant publication ; détail `quiz/INVALID_QUIZ` si incomplet. |
| `POST /tasks/{task_id}/attachments` | OK | 201, 413, 415 sur le contenu réel, limites 50 Mo / 250 Mo / 10 fichiers. |
| `DELETE /tasks/{task_id}/attachments/{attachment_id}` | OK | 204, fichier supprimé même si la base échoue. |
| `GET /attachments/{attachment_id}/download-url` | Corrigé en étape 25 | `url` est une URI absolue construite depuis `PUBLIC_API_ORIGIN`. |
| `GET /tasks/{task_id}/quiz` | OK | Bonnes réponses présentes, réservé au propriétaire. |
| `PUT /tasks/{task_id}/quiz` | OK | 1-30 questions, 2-6 options, une bonne réponse, 409 `QUIZ_LOCKED`. |
| `POST /tasks/{task_id}/work-sessions` | Corrigé en étapes 43-44 | Délégueur propriétaire, tâche clôturée, candidature acceptée, 201/403/404/409/422. |
| `POST /tasks/{task_id}/recommendations` | Corrigé en étapes 45-46 | Mêmes règles, auteur = délégueur, sujet = collaborateur, 201/403/404/409/422. |
| `GET /tasks/{task_id}/applications` | OK | Tri score puis date, `include_rejected`, `pending_quiz` masqué. |
| `POST /tasks/{task_id}/applications` | OK | 201, `quiz_attempt` conforme, codes 403 et 409 documentés. |
| `GET /open-tasks` | OK | Filtres `q`, `skill_ids`, pagination 10. |
| `GET /open-tasks/{task_id}` | Corrigé en étape 38 | Réputation du délégueur calculée depuis `offer.reviews` via `OfferStatsService`, puis transmise à l'affichage. |
| `DELETE /applications/{application_id}` | OK | 204, 404 sur ressource d'autrui, 409 si non retirable. |
| `POST /applications/{application_id}/accept` | OK | Verrou de la dernière place, 409 `NO_PLACES_LEFT`. |
| `POST /applications/{application_id}/reject` | OK | Motif stocké ; absent de la réponse comme prévu au contrat. |
| `POST /applications/{application_id}/retest` | OK | Une seule invitation, 409 `RETEST_NOT_ALLOWED`. |
| `POST /applications/{application_id}/respond` | OK | Délai 48 h contrôlé en base, 409 `RESPONSE_EXPIRED`. |
| `POST /quiz-attempts` | OK | 201, invitation tentative 2, minuteur serveur. |
| `GET /me/quiz-attempts` | OK | Tri décroissant, statuts `to_take/completed/expired`. |
| `GET /quiz-attempts/{id}/current-question` | OK | Reprise après rechargement, aucune bonne réponse renvoyée. |
| `POST /quiz-attempts/{id}/answers` | OK | Ordre imposé, score calculé en SQL, 409 `QUESTION_OUT_OF_ORDER`. |

Aucune opération du contrat n'est manquante : 38 chemins, 45 opérations présentes.

Règle US-45 ajoutée en étape 20 et documentée dans le contrat en étape 39 : la somme des durées du quiz reste entre 60 et 3600 secondes. Chaque question reste positive ; la borne ne s'applique pas à une question isolée.

## Écarts détaillés à discuter

1. **Corps de publication d'une offre — corrigé en étape 15.** Le contrôleur répondait `json('Published')` ; il renvoie maintenant l'objet `Offer` du service (`offer.service.ts:69`), comme prévu au contrat (`:481`). Le test `tests/integration/offers.spec.ts:107` vérifie désormais `id` et `tasks`.
2. **Coordonnées du candidat — corrigé en étape 21.** `OfferContactClient` demande à `offer-service` si le demandeur est un délégueur ayant reçu une candidature ; seulement dans ce cas, `PublicProfileService` ajoute `email` et `phone_number`.
3. **Score et boutons du profil public — corrigé en étape 22.** La route interne reçoit `task_id`, lit `offer.applications` et la dernière tentative `completed`, puis `PublicProfileService` renvoie `application_id` et `last_quiz_score` au délégueur propriétaire de la tâche. Les boutons « Accepter / Nouveau quiz / Refuser » peuvent être pré-remplis.
4. **Rôles de `User` — corrigé en étape 17.** `UsersRepository` agrège `identity.user_roles` avec `array_agg(role ORDER BY role)` ; `publicUser` renvoie cette liste au lieu du seul rôle actif.
5. **PATCH d'un profil métier — corrigé en étape 18.** `UpdateJobProfileDto.title` est optionnel ; sans titre, `JobProfileService` vérifie la propriété puis renvoie le profil existant.
6. **PUT du CV — corrigé en étape 19.** `SaveCvDto.experiences` et `skills` sont optionnels ; le service et le repository utilisent `?? []`, donc un CV minimal est accepté.
7. **Publication d'une tâche — corrigé en étape 16.** `TaskService.publish` vérifie aussi le quiz via `QuizRepository.isValid` : 1 à 30 questions, 2 à 6 options et une seule bonne réponse par question ; sinon 422 `INVALID_QUIZ`.
8. **Réputation du délégueur.** Anciennement neutre dans `offer-service/src/utils/open-task-display.ts`, elle est désormais calculée depuis `offer.reviews` via `OfferStatsService` et testée en intégration.
9. **Fiche candidat.** `offer-service/src/utils/application-display.ts:14-22` fige `average_rating`, `reviews_count` et `bio_excerpt`.
10. **Détails de validation — corrigé en étape 24.** `validation-details.ts` traduit les erreurs zod en `TOO_SHORT`, `TOO_LONG`, `INVALID_FORMAT`, `UNKNOWN_FIELD` ou `INVALID_VALUE` ; le middleware ne renvoie plus systématiquement `INVALID_VALUE`. Le contrat illustrait `INVALID_FORMAT` et `TOO_SHORT` (`:1092`).
11. **Détails de forme — corrigé en étape 28.** URL de téléchargement absolue, `PATCH /tasks` vide accepté, `activeRole` obligatoire et garde de rôle placé par route : 403 seulement quand le contrat le documente, sinon 404 pour les routes owner-only.
12. **Compteurs du profil public — corrigés en étapes 31 à 46.** La migration `010` et `ProfileCounterRepository` fournissent les trois valeurs, exposées par API interne au profil public. La clôture `PATCH /tasks/{task_id}` et les deux routes d'alimentation écrivent désormais les sources réelles.
13. **YAML non validé par un parseur automatique** : aucun module YAML installé dans les deux services ; relecture visuelle seulement.

## Routes présentes dans le code mais hors contrat

| Route | Usage | Référence |
|---|---|---|
| `GET /api/v1/internal/session` | Interne auth → offer, cookie validé côté auth | `auth-service/src/auth/internal.controller.ts:11` |
| `GET /api/v1/internal/users/:user_id/stats` | Interne offer → auth, avis du profil public | `offer-service/src/routes/internal.routes.ts:14` |
| `GET /api/v1/internal/collaborators/:user_id/contact` | Interne auth → offer, autorisation d'afficher les coordonnées | `offer-service/src/routes/internal.routes.ts:28` |
| `GET /api/v1/internal/collaborators/:user_id/counters` | Interne auth → offer, compteurs du profil public | `offer-service/src/routes/internal.routes.ts:44` |
| `GET /api/v1/attachments/:id/file` | Téléchargement signé généré par `download-url` | `offer-service/src/routes/attachment-public.routes.ts:13` |
| `GET /health` | Sonde infrastructure | `offer-service/src/routes/health.routes.ts:6` |
| `GET /docs` | Swagger, hors production | `auth-service/src/main.ts:39` |

## Conforme sans réserve

Statuts et codes d'erreur de la connexion, verrouillage 5 échecs/15 minutes, cookie `HttpOnly`/`SameSite=Lax`/`Secure` en production, bcrypt et SHA-256, email normalisé, transactions multi-tables, isolation des ressources par propriétaire, limites de fichiers, quiz verrouillé, verrou de la dernière place, délai de réponse 48 h, quiz candidat sans `is_correct`, erreurs au format `{ error: { code, details, correlation_id } }`, UUID et montants XOF entiers.

## Décisions prises le 2026-11-29

- Aucune décision en attente pour l'écart 3 : le contrat prévoyait déjà `last_quiz_score` et `application_id`, l'étape 22 les alimente réellement.
- Migration `010` créée dans `taskd-db/migrations/010_profile_counters.sql` et appliquée sur `taskd` le 2026-11-29 : `offer.work_sessions` pour `hours_worked` en minutes entières, `offer.recommendations` distincte de `offer.reviews`, et `offer.tasks.completed_at` pour dater la clôture. `completed_tasks_count` comptera les tâches distinctes avec candidature `accepted` et tâche `completed`.
- Réputation du délégueur : calculer les valeurs réelles dans `offer-service` et les transmettre à `auth-service` par l'API interne, sans lecture directe du schéma `offer`.
- Contrat : documenter la borne 60-3600 secondes sur la somme des durées du quiz ; le frontend devra être prévenu de cette précision.
- Clôture des tâches via `PATCH /tasks/{task_id}` avec `status: completed` ; le contrat est mis à jour avant le code pour éviter une nouvelle route non prévue.
- Alimentation des compteurs par le délégueur propriétaire après clôture : `POST /tasks/{task_id}/work-sessions` et `POST /tasks/{task_id}/recommendations`, réservés à une candidature `accepted`. Ces deux routes sont implémentées et testées.
