# TaskD — Instructions permanentes pour l'agent (opencode)

Tu lis ce fichier au début de CHAQUE session. Il définit le périmètre, l'organisation du code et la façon de travailler.

## 1. Mission et périmètre

- Nous travaillons **uniquement sur le BACKEND** du projet TaskD (plateforme de délégation de tâches, projet IWEY School).
- Périmètre autorisé : `identity-service/`, `offer-service/`, `taskd-db/` (lecture seule, voir §6), et `docs/`.
- Hors périmètre, ne rien créer ni modifier : frontend, interfaces, pages, composants, styles, React/Vue/Next, application mobile. Le frontend est fait par un binôme ; **le contrat d'API (`docs/taskd-api-contract.openapi.yaml`) est la frontière** entre nos deux travaux.
- Si une demande semble sortir du backend, signale-le et ne la fais pas.

## 2. Le développeur est débutant

- Explique en français simple, une phrase par notion nouvelle (ex. « une transaction = tout réussit ou rien n'est enregistré »).
- Avance par petites étapes. Une étape = un sujet précis. Ne fais jamais plusieurs étapes d'un coup.
- Commente le code en français : le POURQUOI, pas seulement le quoi.
- Avant de modifier plusieurs fichiers, annonce la liste des fichiers et ce que chacun va contenir.
- Ne fais PAS de `git commit` toi-même : propose un message de commit (en anglais, format `feat(identity): add register route`) et laisse-moi le faire.
- Si une information manque ou si deux documents se contredisent, pose la question. N'invente jamais une table, une colonne, une route ou une règle.

## 3. Documents de référence (ordre de priorité en cas de conflit)

1. `taskd-db/migrations/*.sql` : le schéma réel de la base (déjà appliqué).
2. `docs/taskd-api-contract.openapi.yaml` : routes, champs, codes d'erreur.
3. `docs/Cahier_des_charges_TaskD_-_IWEY.pdf` : règles de gestion et user stories (US-xx).
4. `docs/mld.md` (s'il existe) : explications du modèle.
5. `docs/ETAT_AVANCEMENT.md` : où nous en sommes. **Tu le lis au début de chaque session et tu le mets à jour à la fin de chaque étape.**

## 4. Stack imposée

Node.js, Express, TypeScript en mode strict, pnpm, PostgreSQL via `pg` (requêtes paramétrées UNIQUEMENT : jamais de concaténation de chaînes SQL), zod pour la validation, Vitest et Supertest pour les tests. Ne change pas de technologie sans me demander.

## 5. Organisation du code (identique dans chaque service)

```
<service>/
├── src/
│   ├── config/         # env.ts, db.ts : configuration et connexion
│   ├── routes/         # une URL → un contrôleur (ex. auth.routes.ts)
│   ├── controllers/    # lit la requête, appelle UN service, répond (ex. auth.controller.ts)
│   ├── services/       # TOUTES les règles de gestion (ex. auth.service.ts)
│   ├── repositories/   # TOUT le SQL, et seulement ici (ex. user.repository.ts)
│   ├── middlewares/    # authentification, rôles, validation, erreurs
│   ├── schemas/        # schémas zod (ex. register.schema.ts)
│   ├── errors/         # AppError et codes d'erreur
│   ├── types/          # types TypeScript partagés
│   ├── utils/          # petites fonctions pures (hash, jetons, slug...)
│   ├── app.ts          # construit l'application Express
│   └── server.ts       # démarre le serveur (seul fichier qui ouvre un port)
├── tests/
│   ├── unit/           # tests des services sans HTTP ni base
│   └── integration/    # tests Supertest sur la vraie base
├── .env.example        # variables sans secret
└── README.md
```

Règles de structure :
- Un fichier = une responsabilité. Un fichier dépasse rarement 150 lignes ; au-delà, propose de le découper.
- Noms de fichiers en minuscules avec points : `auth.service.ts`, `user.repository.ts`. Noms de fonctions en anglais, explicites.
- Les contrôleurs ne contiennent aucune règle métier ; les services ne contiennent aucun SQL ; les repositories ne contiennent aucune règle métier.
- Une écriture qui touche plusieurs tables se fait dans UNE transaction.
- Aucune valeur « magique » éparpillée : constantes nommées dans un fichier dédié (ex. durée de session, nombre d'échecs de connexion).

## 6. Règles techniques non négociables

- Routes sous `/api/v1`. Identifiants UUID. Dates ISO 8601. Montants en entiers XOF.
- Erreurs : `{ "error": { "code": "...", "details": [{"field","code"}], "correlation_id": "..." } }`. Jamais de phrase en français dans l'API : seulement des codes stables.
- Session : cookie `taskd_session` (HttpOnly, SameSite=Lax, Secure en production), 7 jours d'inactivité. Jeton aléatoire de 32 octets ; seul son hash SHA-256 est stocké (`identity.sessions`).
- Mots de passe : bcryptjs, jamais renvoyés ni journalisés. Email stocké en minuscules.
- Chaque route vérifie le rôle (`delegator` ou `collaborator`) ET que la ressource appartient à l'utilisateur.
- Un service n'écrit que dans son schéma PostgreSQL (`identity-service` → `identity` ; `offer-service` → `offer`).
- Aucun secret dans le code ni dans Git. Les mots de passe viennent de `.env`, qui est dans `.gitignore`.

## 7. Interdictions

- Ne modifie JAMAIS `taskd-db/migrations/001` à `006` (déjà appliquées). Si le schéma doit changer, propose une migration `007` et attends mon accord.
- Ne modifie pas le contrat d'API sans me le dire clairement : le frontend s'appuie dessus. Propose le changement, explique l'effet pour le frontend, attends mon accord.
- Aucune commande destructive (`DROP`, `TRUNCATE`, `rm -rf`, reset de base) sans mon accord explicite.
- N'installe pas de dépendance sans me dire laquelle et à quoi elle sert.
- Ne « corrige » pas des fichiers hors de l'étape en cours.

## 8. Rapport de fin d'étape (obligatoire)

À la fin de CHAQUE étape, affiche ce rapport, puis mets à jour `docs/ETAT_AVANCEMENT.md` :

1. **Ce qui a été fait** (liste de fichiers créés ou modifiés, avec une phrase par fichier).
2. **Comment vérifier** (commandes exactes pour PowerShell : `pnpm typecheck`, `pnpm test`, appel d'API).
3. **Résultat de ces vérifications** (ne dis « ça marche » que si tu as réellement lancé la commande ; sinon écris « non vérifié »).
4. **Ce qui n'est pas fait ou reste fragile.**
5. **Écarts constatés** entre le contrat, la base et le cahier des charges.
6. **Décisions à prendre** par moi.
7. **Message de commit proposé.**
8. **Prochaine étape recommandée.** Puis arrête-toi et attends mon accord.

## 9. Environnement

Windows, PowerShell. PostgreSQL tourne dans Docker (conteneur `taskd-db`, base `taskd`). Chaque service se connecte avec son propre rôle limité (`identity_service`, `offer_service`) via `DATABASE_URL` dans `.env`. Comptes de démonstration (mot de passe `Password123`) : `awa@example.com` (collaboratrice), `kofi@example.com` (délégueur), `yao@example.com` (les deux rôles).
