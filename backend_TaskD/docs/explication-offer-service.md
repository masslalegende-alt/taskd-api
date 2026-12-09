# Explication simple — offer-service

`offer-service` gère les offres, les tâches, les pièces jointes, les quiz et les candidatures. Il écoute sur le port `3002`. Ce service n'a pas accès aux sessions : il demande à `auth-service` de valider le cookie à chaque requête protégée.

## Routes, tables et règles

| Route | Ce qu'elle fait | Tables touchées | Règles (US) |
|---|---|---|---|
| `GET /me/offers`, `POST /offers` | Liste et crée les offres du délégueur | `offer.offers` | US-10 : recherche sans accents, 5 offres par page |
| `GET/PATCH /offers/{id}` | Lit ou modifie une offre | `offer.offers` | US-15 : personne ne voit l'offre d'un autre |
| `POST /offers/{id}/publish` | Publie une offre | `offer.offers`, `offer.tasks` | US-15 : au moins une tâche complète ; `budget_warning` non bloquant |
| `POST /offers/{id}/tasks` | Crée un brouillon de tâche | `offer.tasks` | US-11 : 10 tâches maximum, nom unique, deadline demain |
| `GET/PATCH /tasks/{id}` | Lit et complète la tâche | `offer.tasks`, `task_skills` | US-11, US-12 : assistant en étapes, 1 à 8 compétences |
| `POST /tasks/{id}/publish` | Publie la tâche | `offer.tasks`, `task_skills`, quiz en lecture | US-11, US-14 : niveau, budget, compétences et quiz valide obligatoires |
| `POST/DELETE /tasks/{id}/attachments` | Ajoute ou retire un fichier | `task_attachments`, fichier local | US-13 : type vérifié sur le contenu, 50 Mo par fichier, 250 Mo par tâche |
| `GET /attachments/{id}/download-url` | Crée un lien signé | Aucune écriture | US-13 : URI absolue valable 15 minutes, origine définie par `PUBLIC_API_ORIGIN` |
| `GET/POST /tasks/{id}/quiz` | Lit ou remplace le quiz du délégueur | `quizzes`, `questions`, `options` | US-14 : 1-30 questions, une seule bonne réponse, verrou dès la 1re tentative |
| `GET /open-tasks` | Liste les tâches ouvertes | `tasks`, `task_skills`, `applications` | US-20, US-21 : publiées, non expirées, place libre, 10 par page |
| `GET /open-tasks/{id}` | Détail d'une tâche ouverte | idem + `offers` | US-21 : `already_applied` pour le collaborateur connecté |
| `POST/GET /tasks/{id}/applications` | Postule et liste les candidats | `applications` | US-22 : profil complet, pas deux fois, pas sur sa propre tâche |
| `DELETE /applications/{id}` | Retire une candidature | `applications` | US-22 : seulement si la candidature est retirable |
| `POST /applications/{id}/accept` | Sélectionne un candidat | `applications`, `tasks` | US-16 : transaction avec verrou, jamais plus de candidats que de places |
| `POST /applications/{id}/reject` | Refuse un candidat | `applications` | US-17 : motif enregistré |
| `POST /applications/{id}/retest` | Propose un nouveau quiz | `attempts` | US-17 : une seule invitation, tentative 2 |
| `POST /applications/{id}/respond` | Accepte ou refuse la mission | `applications` | US-18 : réponse sous 48 heures |
| `POST /quiz-attempts` | Démarre l'invitation au quiz | `attempts`, `applications` | US-23, US-25 : minuteur calculé par le serveur |
| `GET /me/quiz-attempts` | Liste « Mes tests » | `attempts`, `quizzes` | US-25 : à passer, terminé ou expiré |
| `GET /quiz-attempts/{id}/current-question` | Renvoie la question courante | `attempts`, `questions`, `options` | US-23 : aucune bonne réponse n'est envoyée |
| `POST /quiz-attempts/{id}/answers` | Enregistre une réponse | `attempts`, `attempt_answers`, `applications` | US-23, US-24 : une question à la fois, score calculé en base |
| `GET /internal/users/{id}/stats` | Avis pour le profil public | `reviews`, `applications` | Route interne protégée par `x-internal-token` |

Le statut d'une offre n'est pas stocké : il est calculé à partir des tâches (`draft`, `pending`, `in_progress`, `completed`).
Le score d'un quiz n'est jamais envoyé par le client : le serveur compte les bonnes réponses avec une requête SQL.

## Cinq notions à expliquer à l'oral

1. **Session vérifiée à distance.** Les sessions sont dans `identity` ; `offer-service` appelle `GET /internal/session` avec un secret partagé. Une déconnexion est donc immédiate.
2. **Transaction.** L'acceptation d'un candidat modifie la candidature et parfois la tâche : les deux changements réussissent ensemble ou sont annulés ensemble.
3. **Verrou `SELECT ... FOR UPDATE`.** Deux délégueurs peuvent cliquer en même temps pour la dernière place. Le verrou force le deuxième à attendre, puis il voit qu'il n'y a plus de place et reçoit 409.
4. **Lien signé.** Le serveur joint un token calculé avec un secret et une date d'expiration. Le fichier reste privé, mais le lien fonctionne 15 minutes sans cookie.
5. **Score côté serveur.** Le client reçoit les options sans `is_correct`. Il ne peut donc pas tricher en envoyant son propre score.

## Vérification

```powershell
cd C:\Users\ADMIN\Desktop\Projet_Taskd\offer-service
pnpm typecheck
pnpm test
pnpm build
```
