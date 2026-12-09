# gateway — passerelle unique de l'API TaskD

## Pourquoi ce service existe

Le frontend appelle **une seule adresse** : `http://localhost:8080/api/v1/...`
(voir `TASKD_API_ORIGIN` dans `tasd_frontend/.env.local` et les `rewrites` de
`tasd_frontend/next.config.ts`). Or nos routes vivent dans deux services :

| Service | Port | Routes |
|---|---|---|
| `auth-service` | 3001 | `/auth/*`, `/me`, `/me/cv`, `/me/job-profiles`, `/skills`, `/collaborators/*` |
| `offer-service` | 3002 | `/offers/*`, `/tasks/*`, `/open-tasks/*`, `/applications/*`, `/quiz-attempts/*`, `/me/offers`, `/me/quiz-attempts`, `/attachments/*`, `/health` |

La passerelle choisit le bon service, transmet la requête **telle quelle**
(cookie `taskd_session` compris) et renvoie la réponse sans la modifier.
Elle ne contient **aucune règle métier** : seulement du routage.

Le cas qui a motivé son existence : `/me` appartient à `auth-service`, mais
`/me/offers` appartient à `offer-service`. Sans passerelle, le frontend
recevait 404 sur `GET /me/offers` (étape 23).

## Démarrage

```powershell
cd backend_TaskD\gateway
pnpm install     # une seule fois : installe tsx, typescript et @types/node
pnpm dev         # écoute sur http://localhost:8080
```

Vérification :

```powershell
Invoke-WebRequest http://localhost:8080/health                       # {"status":"ok",...}
Invoke-WebRequest http://localhost:8080/api/v1/open-tasks            # catalogue offer-service
```

Les deux services doivent tourner avant la passerelle (3001 et 3002).

## Variables d'environnement

| Variable | Rôle | Défaut |
|---|---|---|
| `GATEWAY_PORT` | Port d'écoute | `8080` |
| `AUTH_SERVICE_URL` | Base de `auth-service` | `http://localhost:3001/api/v1` |
| `OFFER_SERVICE_URL` | Base de `offer-service` | `http://localhost:3002/api/v1` |

Aucun secret ici : la passerelle ne possède ni base de données ni jeton.

## Organisation du code

- `src/routes.ts` : la table chemin → service, dérivée du contrat
  (`docs/taskd-api-contract.openapi.yaml`). C'est le seul fichier à modifier
  quand une route est ajoutée.
- `src/server.ts` : écoute, transfert des requêtes/réponses, erreurs au format
  du contrat (`NOT_FOUND`, `UPSTREAM_UNAVAILABLE`).

## Limites connues

- Pas de limitation de débit ni d'authentification : c'est un outil de
  développement, à placer derrière un vrai reverse proxy en production.
- Une panne de l'un des deux services produit `502 UPSTREAM_UNAVAILABLE`.
