# Explication simple — service d'identité (auth-service)

Le service d'identité est dans `auth-service/`. Le dossier `identity-service/` prévu au départ n'a pas été créé : le code est déjà intégré et écoutes sur le port `3001`.
Toutes les routes sont sous `/api/v1`. Une session est un cookie `taskd_session` : le navigateur l'envoie à chaque requête, le serveur vérifie sa date et son hash.

## Routes, tables et règles

| Route | Ce qu'elle fait | Tables touchées | Règles (US) |
|---|---|---|---|
| `POST /auth/register` | Crée un compte, un rôle, un jeton d'email et une session | `identity.users`, `user_roles`, `sessions`, `email_verification_tokens` | US-03, US-04 : email en minuscules, mot de passe haché, CGU acceptées |
| `POST /auth/login` | Ouvre une session | `users`, `login_attempts`, `sessions` | US-05 : 5 échecs en 15 minutes bloquent le compte |
| `POST /auth/logout` | Invalide la session et efface le cookie | `sessions` | US-06 |
| `PATCH /auth/active-role` | Change le rôle actif | `user_roles` | US-06 : le rôle doit appartenir au compte |
| `POST /auth/password/forgot` | Envoie un lien de réinitialisation | `password_reset_tokens` | US-40 : répond toujours 202, même si l'email est inconnu |
| `POST /auth/password/reset` | Change le mot de passe et ferme les autres sessions | `password_reset_tokens`, `users`, `sessions` | US-40 : jeton valable 1 heure, une seule utilisation |
| `POST /auth/email/verify` | Confirme l'adresse email | `email_verification_tokens`, `users` | US-03 : jeton valable 24 heures |
| `GET /me` | Renvoie l'utilisateur connecté et son profil | `users`, `user_roles`, `cv`, `cv_experiences`, `cv_skills` | US-06 : `profile_completed` seulement si CV complet |
| `GET/POST /me/job-profiles` | Liste et crée les profils métier | `job_profiles` | US-07 : 5 maximum, pas de doublon |
| `PATCH/DELETE /me/job-profiles/{id}` | Modifie ou supprime un profil métier | `job_profiles` | US-07 : la position 1 est le titre affiché |
| `GET/PUT /me/cv` | Lit ou remplace le CV | `cvs`, `cv_experiences`, `cv_skills` | US-08 : remplacement en une transaction, dates `AAAA-MM` |
| `GET /skills` | Cherche une compétence | `offer.skills` en lecture seule | US-09 : recherche insensible à la casse |
| `GET /collaborators/{user_id}/profile` | Profil public d'un collaborateur | `users`, `job_profiles`, `cvs` + API interne `offer` | US-09 : coordonnées, score et candidature visibles pour un délégueur autorisé ; trois compteurs à `0`, aucune source fiable aujourd'hui |
| `GET /internal/session` | Valide le cookie pour `offer-service` | `sessions` | Route interne protégée par `x-internal-token` |

Un compte avec deux rôles est stocké dans deux lignes de `user_roles`. `GET /me` renvoie les deux dans `roles`, triés par ordre alphabétique. Le rôle actif est une colonne de `users`.
Le service n'écrit jamais dans le schéma `offer` : il lit seulement `offer.skills` et appelle `offer-service` pour les avis, les coordonnées, le score et la candidature. `completed_tasks_count`, `recommendations_count` et `hours_worked` restent à `0` tant que leur source n'est pas définie.

## Cinq notions à expliquer à l'oral

1. **Hachage de mot de passe.** On ne garde jamais le mot de passe en clair : bcrypt le transforme en une empreinte que l'on ne peut pas lire en sens inverse.
2. **Session par cookie.** Le serveur crée un jeton de 32 octets, en stocke seulement le hash SHA-256, et met le jeton brut dans un cookie `HttpOnly` que le JavaScript du navigateur ne peut pas lire.
3. **Transaction.** Une transaction = tout réussit ou rien n'est enregistré. Par exemple, si le CV est inséré mais qu'une compétence échoue, on annule tout.
4. **Séparation en couches.** Le contrôleur lit la requête, le service décide des règles, le repository parle à PostgreSQL. On peut changer la base sans toucher aux règles.
5. **Requête paramétrée.** On écrit `WHERE email = $1` et on passe la valeur séparément. Le texte envoyé par l'utilisateur ne peut pas devenir une commande SQL.

## Vérification

```powershell
cd C:\Users\ADMIN\Desktop\Projet_Taskd\auth-service
pnpm test
$env:DATABASE_URL='postgres://taskd:taskd@localhost:5432/taskd'; pnpm run test:e2e
pnpm run build
```
