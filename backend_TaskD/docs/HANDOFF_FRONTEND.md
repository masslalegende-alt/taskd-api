# Note de livraison frontend — TaskD backend

Date : 2026-11-29. Périmètre : changements du contrat `docs/taskd-api-contract.openapi.yaml` utiles au frontend. Aucun fichier frontend n'a été modifié.

## À lire en premier

Le contrat passe de 36 chemins / 43 opérations à 38 chemins / 45 opérations. Toutes les routes restent sous `/api/v1` avec le cookie `taskd_session`.

## 1. Clôture d'une tâche

La route existante `PATCH /tasks/{task_id}` accepte désormais :

```json
{ "status": "completed" }
```

Réponse : `200` avec la tâche complète, y compris `completed_at` au format ISO 8601.

Règles côté serveur :

- le délégueur propriétaire seulement ;
- une tâche `draft` ne peut pas être clôturée ;
- plusieurs appels de clôture ne changent pas la date déjà enregistrée ;
- un corps vide continue de renvoyer `200` sans écriture.

Erreurs possibles : `403` si le rôle est collaborateur, `404` si la tâche appartient à un autre, `409` si la clôture n'est pas autorisée, `422` si le corps est invalide.

## 2. Enregistrer les minutes de travail

Nouvelle route `POST /tasks/{task_id}/work-sessions`.

Corps :

```json
{
  "collaborator_id": "22222222-2222-4222-8222-222222222222",
  "duration_minutes": 150
}
```

Réponse `201` :

```json
{
  "id": "...",
  "task_id": "...",
  "application_id": "...",
  "collaborator_id": "...",
  "duration_minutes": 150,
  "created_at": "2026-11-29T10:00:00.000Z"
}
```

Règles :

- appeler après la clôture de la tâche ;
- la candidature du collaborateur doit être `accepted` ;
- une seule session par candidature ;
- `duration_minutes` doit être un entier positif.

Codes : `201`, `403` rôle incorrect, `404` tâche introuvable ou non possédée, `409` `WORK_SESSION_CONFLICT`, `422` corps invalide.

## 3. Déposer une recommandation

Nouvelle route `POST /tasks/{task_id}/recommendations`.

Corps :

```json
{ "collaborator_id": "22222222-2222-4222-8222-222222222222" }
```

Réponse `201` :

```json
{
  "id": "...",
  "task_id": "...",
  "author_id": "...",
  "subject_id": "...",
  "created_at": "2026-11-29T10:00:00.000Z"
}
```

Règles :

- l'auteur est le délégueur connecté, le sujet est le collaborateur ;
- mêmes conditions de clôture et de candidature acceptée ;
- une seule recommandation par tâche, auteur et sujet.

Codes : `201`, `403`, `404`, `409` `RECOMMENDATION_CONFLICT`, `422`.

## 4. Effet sur le profil public

`GET /collaborators/{user_id}/profile` renvoie maintenant de vrais compteurs :

- `completed_tasks_count` : tâches clôturées avec candidature acceptée ;
- `recommendations_count` : recommandations reçues ;
- `hours_worked` : somme des minutes / 60, en entier.

Si aucune source n'existe encore, les valeurs restent à `0`. Le frontend n'a pas besoin d'appeler les routes internes : `auth-service` le fait déjà via un secret partagé.

## 5. Précision US-45 sur le quiz

`duration_seconds` d'une question est un entier positif. La somme de toutes les questions d'un quiz doit rester entre `60` et `3600` secondes. La borne s'applique au total, pas à une question isolée.

Un quiz invalide lors de la publication d'une tâche donne `422` avec le détail `quiz/INVALID_QUIZ`.

## 6. Parcours recommandé côté interface

1. Le délégueur clique sur « Clôturer la tâche » : `PATCH /tasks/{task_id}` avec `status: completed`.
2. Il saisit les minutes : `POST /tasks/{task_id}/work-sessions`.
3. Il dépose un avis : `POST /tasks/{task_id}/recommendations`.
4. Le profil du collaborateur affiche les compteurs mis à jour au prochain chargement.

Les erreurs `409` doivent être comprises comme « action déjà faite ou conditions non réunies » : le frontend peut afficher un message simple sans modifier le statut local.
