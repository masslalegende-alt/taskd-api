# auth-service — identité et profil (TaskD)

Service d'identité de TaskD, intégré dans ce dépôt sous `auth-service/`. Il écoute sur `http://localhost:3001/api/v1`. Le contrat partagé avec le frontend est [`docs/taskd-api-contract.openapi.yaml`](../docs/taskd-api-contract.openapi.yaml). Une explication simple est dans [`docs/explication-identity-service.md`](../docs/explication-identity-service.md).

## Routes implémentées

- `POST /auth/register` : crée un compte, son rôle, un jeton de confirmation et ouvre une session.
- `POST /auth/login` : ouvre une session ; cinq échecs en quinze minutes bloquent l'identifiant.
- `POST /auth/logout` : invalide la session ; `PATCH /auth/active-role` change le rôle actif.
- `POST /auth/password/forgot` et `POST /auth/password/reset` : mot de passe oublié.
- `POST /auth/email/verify` : confirme une adresse avec un jeton valable 24 heures.
- `GET /me` : utilisateur de la session, avec `profile_completed`.
- `GET/POST /me/job-profiles` et `PATCH/DELETE /me/job-profiles/{id}` : cinq profils métier maximum.
- `GET/PUT /me/cv`, `GET /skills` : CV en une transaction et compétences.
- `GET /collaborators/{user_id}/profile` : profil public d'un collaborateur.
- `GET /internal/session` : valide le cookie pour `offer-service` ; exige `x-internal-token`.

En développement, le front appelle l'API depuis `http://localhost:3000` avec les cookies inclus. Le cookie `taskd_session` est `HttpOnly` et `SameSite=Lax` ; il est `Secure` seulement en production, sinon le navigateur le refuserait en HTTP local.

**Stockage :** utilisateurs, rôles, sessions, CV et profils métier sont dans le schéma `identity`. Le référentiel des compétences est lu dans `offer`. Seul le hash SHA-256 du jeton de session est stocké ; le mot de passe est haché avec bcrypt. Une écriture qui touche plusieurs tables passe par une transaction.

**Erreurs :** `{ "error": { "code", "details", "correlation_id" } }`. Les phrases françaises restent dans la documentation, jamais dans l'API.

## Variables d'environnement

| Variable | Rôle | Statut |
|---|---|---|
| `DATABASE_URL` | Connexion PostgreSQL | Requise au démarrage |
| `FRONTEND_ORIGIN` | Origine autorisée par CORS | Optionnelle, défaut `http://localhost:3000` |
| `INTERNAL_SERVICE_TOKEN` | Secret partagé avec `offer-service` | Requis pour la route interne |
| `OFFER_SERVICE_URL` | Appel interne aux statistiques du profil public | Optionnel : sans lui, les avis sont vides |
| `NODE_ENV` | `development`, `test` ou `production` | Optionnel, défaut `development` |
| `OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET` | Observabilité NestJS Observe | Optionnels en local |

NestJS charge automatiquement `auth-service/.env`, puis `.env.taskD` comme fallback local. Renseigne `DATABASE_URL` dans l'un de ces fichiers avec l'adresse et les identifiants réels de PostgreSQL. Son format est `postgresql://<utilisateur>:<mot_de_passe>@<hôte>:<port>/<base>`. Ces fichiers sont ignorés par Git : n'y mets jamais de vrai secret dans un commit. Voir `.gitignore`.

## Démarrage local

Depuis la racine, démarrer PostgreSQL et appliquer les migrations avec Git Bash ou WSL :

```bash
docker compose -f taskd-db/docker-compose.yml up -d
./taskd-db/scripts/migrate.sh
./taskd-db/scripts/seed.sh
```

Puis, dans PowerShell :

```powershell
cd auth-service
# Utilise .env pour la configuration locale standard.
# .env.taskD est également accepté comme fichier local existant.
pnpm install
pnpm run start:dev
```

Le compose local définit le compte de développement `taskd` et la base `taskd`. Si PostgreSQL utilise d'autres paramètres, modifie `DATABASE_URL` dans `.env` avant de lancer le service. En production, utiliser le rôle `identity_service` avec des identifiants injectés par l'environnement.

## Vérifications

```powershell
pnpm test
$env:DATABASE_URL = 'postgres://taskd:taskd@localhost:5432/taskd'; pnpm run test:e2e
pnpm run build
```

Les tests unitaires n'utilisent ni HTTP ni base. Les tests e2e utilisent la base définie par `DATABASE_URL`. Ne supprime pas la base de démonstration sans accord.

## Organisation du code

- `src/auth/*.controller.ts` : lit la requête et appelle un service, sans règle métier.
- `src/auth/*.service.ts` : règles métier et erreurs stables, sans SQL.
- `src/auth/*.repository.ts` : tout le SQL, avec `$1`, `$2`, jamais de concaténation.
- `src/common/` : filtre d'erreurs, validation, garde de session, constantes.
- `test/app.e2e-spec.ts` : routes HTTP avec Supertest ; `src/**/*.spec.ts` : services sans base.

## Swagger

1. Démarrer le service avec `pnpm run start:dev`.
2. Ouvrir http://localhost:3001/docs.
3. Choisir une route, cliquer sur **Try it out**, puis **Execute**.

Le document brut est sur http://localhost:3001/docs-json. Swagger est désactivé quand `NODE_ENV=production`.

## Limites connues

- Les coordonnées du candidat et le score du dernier quiz ne sont pas encore exposés dans le profil public (voir `docs/AUDIT_CONTRAT.md`).
- Les envois d'email utilisent une boîte en mémoire : les liens sont perdus au redémarrage.
- Aucune protection CSRF supplémentaire n'est ajoutée ; `SameSite=Lax` reste la protection de base.
