# Guide de compréhension du backend TaskD

Ce guide présente le backend tel qu'il existe dans le dépôt. Il s'adresse à une personne qui débute et explique le rôle des dossiers, des fichiers, des fonctions importantes, des algorithmes et des bibliothèques.

## 1. Périmètre et carte générale

Le backend est constitué de trois applications et d'une base PostgreSQL :

| Élément | Rôle | Adresse locale habituelle |
|---|---|---|
| `auth-service/` | Comptes, connexion, sessions, CV et profils | `http://localhost:3001` |
| `offer-service/` | Offres, tâches, fichiers, quiz et candidatures | `http://localhost:3002` |
| `gateway/` | Point d'entrée HTTP qui transmet chaque requête au bon service | `http://localhost:8080` |
| `../taskd-db/` | Schémas, tables, contraintes et données de démonstration PostgreSQL | `localhost:5432` |

Le frontend appelle normalement la passerelle. Celle-ci ne décide pas des règles métier : elle route les requêtes vers `auth-service` ou `offer-service`. Les deux services partagent une base, mais les schémas `identity` et `offer` séparent leurs données et leurs permissions SQL.

Une requête suit généralement ce chemin :

1. La **route** associe un chemin HTTP à un contrôleur.
2. Le **middleware**, le **guard** ou le validateur vérifie les préconditions : format, session, rôle.
3. Le **contrôleur** lit les paramètres HTTP et appelle le service.
4. Le **service** applique les règles métier et choisit la réponse ou l'erreur.
5. Le **repository** exécute le SQL paramétré.
6. La réponse remonte vers le navigateur, éventuellement à travers la passerelle.

Une exception importante est `auth-service` : il est écrit avec NestJS, qui regroupe une partie des routes et de leur configuration dans des contrôleurs et des modules. Il utilise `class-validator` plutôt que Zod. `offer-service`, lui, suit une architecture Express et utilise Zod. Cette différence est réelle dans le dépôt.

## 2. Notions TypeScript expliquées simplement

**TypeScript** est JavaScript avec des informations de types. Le compilateur vérifie certaines erreurs avant l'exécution, puis produit du JavaScript que Node.js peut exécuter. Les types ne valident pas automatiquement les données reçues par HTTP : il faut aussi un validateur exécuté à la réception, comme `class-validator` ou Zod.

| Écriture | Signification |
|---|---|
| `const name: string` | `name` est une chaîne et ne sera pas réaffectée. |
| `let count: number` | `count` est un nombre et peut être réaffecté. |
| `function f(id: string): boolean` | La fonction reçoit une chaîne et renvoie un booléen. |
| `Promise<User>` | La fonction renvoie son résultat plus tard, après une opération asynchrone. |
| `async` / `await` | Permet d'écrire les opérations asynchrones dans l'ordre de lecture. En cas d'échec, l'erreur remonte. |
| `interface User { ... }` | Décrit la forme attendue d'un objet pendant la compilation. |
| `type Role = 'delegator' \| 'collaborator'` | Définit un choix limité de valeurs autorisées par le compilateur. |
| `T[]` | Tableau contenant des valeurs de type `T`. |
| `Page<T>` | Type générique : une page peut contenir des éléments de différents types, tout en gardant une structure commune. |
| `unknown` | Valeur dont le type n'est pas encore connu ; le code doit la vérifier avant de l'utiliser. |
| `null` / `undefined` | Absence explicite de valeur, ou valeur qui n'a pas été trouvée. |
| `import type` | Importe un type uniquement pour la vérification TypeScript ; il ne devient pas un import JavaScript à l'exécution. |
| `as SomeType` | Indique au compilateur comment traiter une valeur. Cela ne transforme ni ne valide la valeur réelle. |
| `@Injectable()`, `@Get()` | Décorateurs NestJS : des métadonnées que Nest utilise pour construire et relier les classes. |

Les classes regroupent un état et des méthodes. Dans NestJS, les dépendances sont généralement fournies au constructeur par injection de dépendances. Dans `offer-service`, les classes de service et de repository sont aussi instanciées et reliées par les contrôleurs/routes.

### Classification des fonctions du projet

- **Fonctions de transport** : contrôleurs et routes traduisent HTTP vers un appel applicatif.
- **Fonctions métier** : services vérifient les règles, les rôles, la propriété et les transitions d'état.
- **Fonctions d'accès aux données** : repositories lisent/écrivent dans PostgreSQL.
- **Fonctions de validation** : DTO et schémas rejettent les entrées mal formées avant les règles métier.
- **Fonctions middleware/guard** : s'exécutent avant le contrôleur pour authentifier, vérifier un rôle ou préparer une corrélation.
- **Fonctions utilitaires pures** : reçoivent des données, calculent un résultat, sans modifier la base ni envoyer de requête HTTP.
- **Fonctions de test** : décrivent un scénario, exécutent le code et vérifient le résultat attendu.

Une fonction **pure** donne le même résultat pour les mêmes entrées et ne modifie pas l'extérieur. Une fonction qui fait une requête SQL, envoie un fichier ou répond à HTTP a un effet de bord : elle est utile, mais il faut souvent la tester avec une base, un faux client ou Supertest.

## 3. Algorithmes et règles techniques à connaître

### Authentification et sécurité

- À l'inscription, le mot de passe est transformé par SHA-256 puis bcrypt ; le mot de passe original n'est pas conservé.
- Le cookie `taskd_session` contient un jeton aléatoire. La base conserve son empreinte SHA-256, pas le jeton utilisable.
- À chaque requête protégée, le serveur retrouve et renouvelle la session. Le service d'offres demande cette vérification au service d'identité via une route interne protégée par `x-internal-token`.
- Après cinq échecs de connexion dans la fenêtre configurée, l'identifiant est temporairement bloqué. La réponse indique le délai avec `Retry-After`.
- Les emails sont normalisés en minuscules. Les requêtes SQL utilisent des paramètres comme `$1`, et non une concaténation de texte provenant du client.

### Transactions et concurrence

Une **transaction** regroupe plusieurs écritures : soit toutes réussissent, soit PostgreSQL annule tout. L'inscription et le remplacement du CV sont des exemples.

La sélection d'un candidat verrouille la ligne de la tâche avec `SELECT ... FOR UPDATE`, puis recompte les places prises dans la transaction. Cela évite que deux demandes simultanées acceptent toutes deux le dernier poste.

### Recherche, pagination et données publiques

- Les listes sont paginées afin de ne pas renvoyer toute la base en une seule réponse.
- La recherche d'offres est préparée en TypeScript : le texte est décomposé en Unicode, les accents sont retirés, puis la comparaison est faite sans distinction d'accent.
- Les données d'affichage sont converties vers des types de réponse dédiés ; le client ne reçoit pas directement toutes les colonnes SQL.
- Le score du quiz est calculé par le serveur et les options envoyées au candidat ne contiennent pas l'indicateur `is_correct`.

### Pièces jointes

Le type d'un fichier est contrôlé à partir de sa signature réelle, pas seulement du nom envoyé par le navigateur. Les limites du projet sont de 50 Mo par fichier et 250 Mo par tâche. Les liens de téléchargement sont signés et expirent ; le contenu peut être transmis en flux pour ne pas charger un gros fichier entier en mémoire.

## 4. Bibliothèques principales

Les versions exactes sont déclarées dans les `package.json` et verrouillées par `pnpm-lock.yaml`.

| Bibliothèque | Utilisation |
|---|---|
| Node.js | Exécute le JavaScript backend, fournit HTTP, flux, fichiers, cryptographie et variables d'environnement. |
| TypeScript | Vérifie les types avant l'exécution et compile les services. |
| NestJS (`@nestjs/common`, `core`, `platform-express`) | Structure `auth-service` avec modules, contrôleurs, guards, filtres et injection de dépendances. |
| Express | Serveur et routes de `offer-service`. |
| `pg` | Connexion PostgreSQL et requêtes paramétrées. |
| `class-validator`, `class-transformer` | Validation et transformation des DTO de `auth-service`. |
| Zod | Validation des variables d'environnement, paramètres et corps HTTP de `offer-service`. |
| `bcryptjs` | Hachage de mot de passe avec bcrypt. |
| `cookie-parser` | Lecture du cookie de session dans les requêtes. |
| `multer` | Réception des pièces jointes HTTP dans `offer-service`. |
| `@nestjs/config` | Configuration NestJS et chargement de la configuration du service d'identité. |
| `@nestjs/swagger` | Génération de la documentation interactive OpenAPI de `auth-service` en développement. |
| `@nestjs/observe` | Instrumentation d'observabilité optionnelle de `auth-service`. |
| `reflect-metadata`, `rxjs` | Dépendances utilisées par l'écosystème NestJS. |
| Vitest | Lance les tests unitaires et d'intégration. |
| Supertest | Envoie des requêtes HTTP de test à une application sans ouvrir un serveur public. |
| `tsx` | Lance les fichiers TypeScript directement pendant le développement. |
| `oxlint`, Prettier | Analyse statique et formatage dans `auth-service`. |

La passerelle utilise les modules HTTP, les flux et `fetch` fournis par Node.js : son `package.json` n'a pas de dépendance de production.

## 5. `auth-service` — identité, session et profils

### Configuration et démarrage

| Fichier | Objectif, problème traité et logique |
|---|---|
| `auth-service/package.json` | Déclare les bibliothèques et commandes (`build`, `start`, `lint`, tests). C'est le point de départ pour savoir comment exécuter ce service. |
| `auth-service/pnpm-lock.yaml` | Fige les versions exactes des dépendances installées ; il ne contient pas la logique métier. |
| `auth-service/nest-cli.json` | Configure les commandes et la génération de projet NestJS. |
| `auth-service/tsconfig.json` | Configure le compilateur TypeScript pour le développement et les vérifications. |
| `auth-service/tsconfig.build.json` | Définit les fichiers et options utilisés pour fabriquer la version exécutable. |
| `auth-service/vitest.config.ts` | Configure les tests unitaires Vitest. |
| `auth-service/vitest.config.e2e.ts` | Configure les tests de bout en bout séparément des tests unitaires. |
| `auth-service/.env.example` | Modèle des variables nécessaires, sans valeur secrète réelle. |
| `auth-service/.gitignore` | Empêche l'ajout de fichiers locaux générés ou confidentiels au dépôt. |
| `auth-service/.gitattributes` | Fixe les conventions Git de fichiers et fins de ligne. |
| `auth-service/.prettierrc` | Règles de formatage Prettier. |
| `auth-service/.oxlintrc.json` | Règles de lint Oxlint. |
| `auth-service/README.md` | Explique les routes, le démarrage, les variables et les commandes de vérification. |
| `auth-service/src/main.ts` | Fonction `bootstrap` crée Nest, installe le préfixe `/api/v1`, cookie, CORS, validation, erreurs et Swagger, puis ouvre le port 3001. C'est le point d'entrée HTTP. |
| `auth-service/src/app.module.ts` | Module racine Nest : assemble le module d'identité, la base de données, la configuration et l'observabilité. |
| `auth-service/src/database/database.module.ts` | Rend le service de base de données disponible par injection Nest. |
| `auth-service/src/database/database.service.ts` | Ouvre le pool PostgreSQL au démarrage et le ferme à l'arrêt ; centralise les requêtes et transactions SQL. |
| `auth-service/scripts/test-api.mjs` | Petit script Node pour appeler l'API en développement et vérifier manuellement un parcours. |

### Authentification, profils et données associées

| Fichier | Objectif, problème traité et fonctions/logique |
|---|---|
| `auth-service/src/auth/auth.module.ts` | Assemble les contrôleurs, services, repositories et clients d'identité pour l'injection Nest. |
| `auth-service/src/auth/auth.controller.ts` | Expose inscription, connexion, déconnexion, mot de passe oublié/réinitialisé et confirmation d'email. `setSessionCookie` configure le cookie de session ; le contrôleur ne doit pas décider des règles d'inscription. |
| `auth-service/src/auth/auth.service.ts` | Règles centrales : `register` normalise les données, hache le mot de passe et crée compte/jeton/session en transaction ; `login` contrôle les échecs, compare le hash et crée une session ; `me` prépare l'utilisateur public ; `logout` révoque la session ; `setActiveRole` vérifie que le compte possède le rôle. `publicUser` masque les détails internes ; les méthodes privées convertissent les erreurs. |
| `auth-service/src/auth/session.guard.ts` | `SessionGuard.canActivate` vérifie le cookie, renouvelle la session, refuse les comptes suspendus et place `userId` et le jeton sur la requête. C'est une barrière avant les routes privées. |
| `auth-service/src/auth/sessions.service.ts` | Crée une session, retrouve/renouvelle une session, révoque un jeton ou toutes les sessions d'un compte. Les jetons sont hachés avant stockage. |
| `auth-service/src/auth/users.repository.ts` | SQL des comptes : recherche par identifiant/UUID, vérification de rôle, confirmation d'email, suspension et statut suspendu. |
| `auth-service/src/auth/login-attempts.repository.ts` | Enregistre les tentatives et compte les échecs récents pour appliquer le blocage temporaire. |
| `auth-service/src/auth/email-sender.ts` | Définit l'interface d'envoi d'email et son adaptateur mémoire de développement. Les messages ne sont pas envoyés par SMTP et disparaissent au redémarrage. |
| `auth-service/src/auth/email-verification.repository.ts` | Crée, cherche et marque comme utilisé un jeton de confirmation ; fournit les opérations transactionnelles associées. |
| `auth-service/src/auth/email-verification.service.ts` | Vérifie la durée et l'usage d'un jeton, puis confirme l'adresse du compte. |
| `auth-service/src/auth/password-reset.repository.ts` | SQL pour retrouver le compte associé à un email et consommer un jeton de réinitialisation. |
| `auth-service/src/auth/password-reset.service.ts` | `forgot` produit une réponse qui ne révèle pas si l'adresse existe ; `reset` vérifie le jeton, change le hash du mot de passe et révoque les sessions. |
| `auth-service/src/auth/me.controller.ts` | Route `GET /me` : récupère l'identité correspondant à la session. |
| `auth-service/src/auth/profile.controller.ts` | Routes de lecture/création/suppression des profils métier du compte. |
| `auth-service/src/auth/job-profile.service.ts` | Liste, crée et supprime des profils métier ; vérifie le rôle collaborateur, le doublon et la limite de cinq. |
| `auth-service/src/auth/job-profile.repository.ts` | SQL des profils métier, avec limitation au propriétaire de la ressource. |
| `auth-service/src/auth/cv.controller.ts` | Routes `GET /me/cv` et `PUT /me/cv`, délègue au service CV. |
| `auth-service/src/auth/cv.service.ts` | Lit et remplace le CV ; exige le rôle collaborateur et confie le remplacement multi-table à une transaction. |
| `auth-service/src/auth/cv.repository.ts` | Lit/écrit CV, expériences et compétences avec SQL paramétré. |
| `auth-service/src/auth/skill.controller.ts` | Expose la recherche HTTP des compétences. |
| `auth-service/src/auth/skill.repository.ts` | Recherche les compétences et vérifie une liste d'identifiants dans le schéma `offer` en lecture seule. |
| `auth-service/src/auth/public-profile.controller.ts` | Expose la consultation du profil public d'un collaborateur. |
| `auth-service/src/auth/public-profile.service.ts` | Assemble les données publiques et applique les règles de visibilité des coordonnées, de la candidature et du score. |
| `auth-service/src/auth/public-profile.repository.ts` | Lit les informations de base du profil public dans les tables d'identité. |
| `auth-service/src/auth/offer-contact.client.ts` | Appelle l'API interne d'offres pour décider si un délégueur peut voir les coordonnées du collaborateur. |
| `auth-service/src/auth/offer-stats.client.ts` | Appelle l'API interne d'offres pour les avis/statistiques liés au profil public. |
| `auth-service/src/auth/offer-counter.client.ts` | Appelle l'API interne de compteurs de profil et vérifie la forme des données reçues. |
| `auth-service/src/auth/internal-service.guard.ts` | Vérifie le secret `x-internal-token` avant d'autoriser une route réservée aux autres services. |
| `auth-service/src/auth/internal.controller.ts` | Routes internes de validation de session et d'échange de données entre services. |
| `auth-service/src/auth/internal.service.ts` | Prépare les informations minimales de session pour `offer-service` sans lui donner accès aux tables de sessions. |
| `auth-service/src/auth/dto/active-role.dto.ts` | Type `ActiveRole` et validation du rôle actif demandé. |
| `auth-service/src/auth/dto/create-job-profile.dto.ts` | Valide le titre reçu lors de la création d'un profil métier. |
| `auth-service/src/auth/dto/forgot-password.dto.ts` | Valide l'email de la demande de réinitialisation. |
| `auth-service/src/auth/dto/job-profile-id.dto.ts` | Valide l'identifiant d'un profil métier dans le chemin HTTP. |
| `auth-service/src/auth/dto/login.dto.ts` | Valide les champs de connexion. |
| `auth-service/src/auth/dto/public-profile.dto.ts` | Valide l'identifiant du profil public et les paramètres optionnels de consultation. |
| `auth-service/src/auth/dto/register.dto.ts` | Valide inscription, email, mot de passe et rôle demandé ; `RequestedRole` limite les rôles au vocabulaire métier. |
| `auth-service/src/auth/dto/reset-password.dto.ts` | Valide le jeton et le nouveau mot de passe. |
| `auth-service/src/auth/dto/save-cv.dto.ts` | Décrit et valide le CV, ses expériences et les compétences soumises. |
| `auth-service/src/auth/dto/update-job-profile.dto.ts` | Valide la modification partielle d'un titre de profil métier. |
| `auth-service/src/auth/dto/verify-email.dto.ts` | Valide le jeton de confirmation d'adresse email. |

### Fichiers communs et tests de `auth-service`

| Fichier | Objectif, problème traité et logique |
|---|---|
| `auth-service/src/common/constants.ts` | Regroupe les durées, seuils et limites nommés : tentatives, jetons, profils, recherche et délai interservice. |
| `auth-service/src/common/json-content-type.guard.ts` | Vérifie que le client envoie le type de contenu JSON attendu avant d'interpréter le corps. |
| `auth-service/src/common/problem.exception.ts` | Définit le format d'erreur applicatif stable et les détails de champ. |
| `auth-service/src/common/problem-details.filter.ts` | Convertit les exceptions en réponses JSON du contrat, avec code/corrélation ; les détails techniques restent dans les journaux. |
| `auth-service/src/common/transforms.ts` | Décorateurs de transformation pour retirer les espaces et normaliser l'email. |
| `auth-service/src/common/validation.ts` | Convertit les erreurs `class-validator` en codes d'erreur et détails de champs stables. |
| `auth-service/src/utils/hash.ts` | `sha256Hex` calcule l'empreinte SHA-256 en hexadécimal pour les jetons et l'étape préalable au hachage du mot de passe. |
| `auth-service/src/utils/hash.spec.ts` | Vérifie le résultat connu de `sha256Hex` et protège contre une régression du calcul. |
| `auth-service/src/auth/auth.service.spec.ts` | Tests unitaires des règles d'inscription/connexion du service avec dépendances simulées. |
| `auth-service/src/auth/cv.service.spec.ts` | Tests unitaires des règles CV sans serveur HTTP ni base réelle. |
| `auth-service/src/auth/internal.service.spec.ts` | Vérifie la construction de la réponse de session interne. |
| `auth-service/src/auth/job-profile.service.spec.ts` | Vérifie les règles de profil métier sans PostgreSQL. |
| `auth-service/src/auth/public-profile.service.spec.ts` | Vérifie les règles de visibilité et d'assemblage du profil public. |
| `auth-service/src/auth/offer-counter.client.spec.ts` | Vérifie les appels du client de compteurs, les paramètres et les réponses invalides. |
| `auth-service/src/auth/offer-stats.client.spec.ts` | Vérifie les appels au client d'avis/statistiques et les erreurs réseau/configuration. |
| `auth-service/test/app.e2e-spec.ts` | Tests HTTP de bout en bout : envoie de vraies requêtes à Nest et vérifie réponses, cookies, validation et règles avec la base de test. |

## 6. `offer-service` — offres, tâches, quiz et candidatures

### Démarrage, configuration et types

| Fichier | Objectif, problème traité et logique |
|---|---|
| `offer-service/package.json` | Déclare Express, PostgreSQL, Zod, Multer et les scripts de développement, test, typecheck et build. |
| `offer-service/pnpm-lock.yaml` | Verrouille les versions réelles des dépendances. |
| `offer-service/tsconfig.json` | Règles de compilation TypeScript du service. |
| `offer-service/vitest.config.ts` | Configure Vitest et les fichiers de test du service. |
| `offer-service/.env.example` | Exemple sans secret des paramètres base, service d'identité et stockage. |
| `offer-service/.gitignore` | Ignore la configuration locale et les fichiers qui ne doivent pas entrer dans Git. |
| `offer-service/README.md` | Routes, règles, configuration, architecture et commandes du service. |
| `offer-service/src/server.ts` | Démarre l'application HTTP sur le port configuré ; c'est le fichier qui ouvre le port. |
| `offer-service/src/app.ts` | `createApp` construit Express et installe cookies, corrélation, JSON, routes, 404 et gestion d'erreurs dans le bon ordre. |
| `offer-service/src/config/env.ts` | Charge le `.env` local si présent et valide les variables avec Zod avant que le service démarre. |
| `offer-service/src/config/db.ts` | Crée le pool PostgreSQL et expose les fonctions de requête/transaction partagées. |
| `offer-service/src/types/request.ts` | Type du rôle et de l'utilisateur authentifié attaché à la requête Express. |
| `offer-service/src/types/offer.ts` | Types de domaine et de réponse : offre, tâche, candidature, quiz, tentative, pages, avis et compteurs. |
| `offer-service/src/constants/applications.ts` | Durées et limites des transitions de candidature, notamment le délai de réponse. |
| `offer-service/src/constants/files.ts` | Types de fichiers acceptés, tailles et limites de pièces jointes. |
| `offer-service/src/constants/open-tasks.ts` | Valeurs par défaut/limites du catalogue des tâches ouvertes et de sa pagination. |
| `offer-service/src/constants/quiz.ts` | Limites et règles générales de construction d'un quiz. |
| `offer-service/src/constants/quiz-attempt.ts` | Valeurs du déroulement d'une tentative : durée, seuils et état du quiz candidat. |

### Routes et contrôleurs

Les fichiers `routes/` déclarent les URL, verbes HTTP, validations et contrôleurs. Les fichiers `controllers/` extraient les entrées de la requête, appellent la règle métier et formatent la réponse.

| Fichier | Objectif |
|---|---|
| `offer-service/src/routes/api.routes.ts` | Assemble les routes principales de l'API offres/tâches/candidatures/quiz. |
| `offer-service/src/routes/health.routes.ts` | Expose le contrôle de santé sans devoir se connecter comme utilisateur. |
| `offer-service/src/routes/internal.routes.ts` | Déclare les routes réservées aux appels interservices. |
| `offer-service/src/routes/offer.routes.ts` | URL HTTP pour lister, créer, lire, modifier et publier des offres. |
| `offer-service/src/routes/task.routes.ts` | URL HTTP pour les tâches d'une offre et leur publication. |
| `offer-service/src/routes/attachment.routes.ts` | URL d'ajout et de suppression d'une pièce jointe. |
| `offer-service/src/routes/attachment-download.routes.ts` | Route authentifiée qui vérifie les droits et fournit un lien de téléchargement signé. |
| `offer-service/src/routes/attachment-public.routes.ts` | Route de téléchargement sans session, autorisée uniquement si la signature et l'expiration sont valides. |
| `offer-service/src/routes/open-task.routes.ts` | URL du catalogue et du détail des tâches visibles aux collaborateurs. |
| `offer-service/src/routes/application.routes.ts` | URL des actions de candidature effectuées par le délégueur. |
| `offer-service/src/routes/application-collaborator.routes.ts` | URL de création/retrait des candidatures côté collaborateur. |
| `offer-service/src/routes/quiz.routes.ts` | URL de lecture et remplacement du quiz du délégueur. |
| `offer-service/src/routes/quiz-attempt.routes.ts` | URL de démarrage, reprise et réponse aux tentatives de quiz. |
| `offer-service/src/controllers/health.controller.ts` | Répond à la vérification de santé du processus. |
| `offer-service/src/controllers/offer.controller.ts` | Adapte les requêtes HTTP d'offre aux méthodes de service. |
| `offer-service/src/controllers/task.controller.ts` | Adapte les requêtes de tâche au service de tâches. |
| `offer-service/src/controllers/attachment.controller.ts` | Reçoit les fichiers et délègue ajout/suppression/téléchargement au service de pièces jointes. |
| `offer-service/src/controllers/open-task.controller.ts` | Lit les filtres du catalogue et renvoie les tâches ouvertes. |
| `offer-service/src/controllers/application.controller.ts` | Traite les opérations de gestion de candidatures du délégueur. |
| `offer-service/src/controllers/application-selection.controller.ts` | Traite acceptation, rejet, invitation à un nouveau quiz et réponse à une sélection. |
| `offer-service/src/controllers/quiz.controller.ts` | Traite le quiz créé par le délégueur. |
| `offer-service/src/controllers/quiz-attempt.controller.ts` | Traite les actions d'une tentative de quiz collaborateur. |
| `offer-service/src/controllers/offer-stats.controller.ts` | Répond à la demande interne d'avis/statistiques d'un utilisateur. |
| `offer-service/src/controllers/contact-eligibility.controller.ts` | Répond à la vérification interne des droits de consultation des coordonnées. |
| `offer-service/src/controllers/profile-counter.controller.ts` | Répond à la demande interne des compteurs de profil. |
| `offer-service/src/controllers/work-session.controller.ts` | Traite l'enregistrement d'une session de travail terminée. |
| `offer-service/src/controllers/recommendation.controller.ts` | Traite l'enregistrement d'une recommandation après mission. |

### Validation, erreurs et authentification

| Fichier | Objectif, problème traité et logique |
|---|---|
| `offer-service/src/middlewares/correlation.middleware.ts` | Attribue un identifiant à la requête pour relier réponse et journaux. |
| `offer-service/src/middlewares/error.middleware.ts` | Convertit les erreurs applicatives et erreurs inconnues au format d'erreur stable ; traite aussi les routes inconnues. |
| `offer-service/src/middlewares/require-auth.middleware.ts` | Envoie le cookie de session à `auth-service`, puis ajoute l'identité validée à la requête. |
| `offer-service/src/middlewares/require-internal-token.middleware.ts` | Refuse les appels internes dont le jeton de service est absent ou incorrect. |
| `offer-service/src/middlewares/require-role.middleware.ts` | Refuse une route si le compte authentifié n'a pas le rôle demandé. |
| `offer-service/src/middlewares/require-role-or-not-found.middleware.ts` | Pour certaines routes privées, répond 404 si le rôle ou la propriété manque afin de ne pas révéler l'existence d'une ressource. |
| `offer-service/src/middlewares/validate.middleware.ts` | Exécute le schéma Zod sur les paramètres, query ou corps avant le contrôleur. |
| `offer-service/src/errors/app-error.ts` | Classe d'erreur métier contenant code et statut HTTP sans coupler les services à Express. |
| `offer-service/src/errors/codes.ts` | Catalogue centralisé des codes d'erreur utilisés par l'API. |
| `offer-service/src/schemas/offer.schema.ts` | Valide les entrées de création/modification d'offre et les filtres de liste. |
| `offer-service/src/schemas/task.schema.ts` | Valide les champs de tâche, identifiants, modifications partielles et transitions permises. |
| `offer-service/src/schemas/attachment.schema.ts` | Valide les métadonnées et paramètres des fichiers joints. |
| `offer-service/src/schemas/open-task.schema.ts` | Valide recherche, filtres, compétences et pagination du catalogue ouvert. |
| `offer-service/src/schemas/application.schema.ts` | Valide les entrées de candidature, sélection, rejet et réponses. |
| `offer-service/src/schemas/quiz.schema.ts` | Valide les questions/options du quiz et les règles de durée et de bonne réponse. |
| `offer-service/src/schemas/quiz-attempt.schema.ts` | Valide les identifiants et réponses d'une tentative. |
| `offer-service/src/schemas/offer-stats.schema.ts` | Valide les paramètres de l'API interne d'avis/statistiques. |
| `offer-service/src/schemas/contact-eligibility.schema.ts` | Valide les identifiants pour la vérification d'accès aux coordonnées. |
| `offer-service/src/schemas/profile-counter.schema.ts` | Valide les paramètres de récupération des compteurs de profil. |
| `offer-service/src/schemas/work-session.schema.ts` | Valide la durée et les données de la session de travail enregistrée. |
| `offer-service/src/schemas/recommendation.schema.ts` | Valide la recommandation créée après une tâche. |

### Services et règles métier

| Fichier | Objectif, fonctions/logique métier |
|---|---|
| `offer-service/src/services/offer.service.ts` | Gère création, liste, recherche, lecture, modification, propriété, statut calculé et publication d'une offre. |
| `offer-service/src/services/task.service.ts` | Gère création/lecture/modification/publication des tâches, prérequis, compétences, quiz valide et limites. |
| `offer-service/src/services/attachment.service.ts` | Vérifie la tâche, les autorisations, le type réel, les tailles, les limites et l'accès au téléchargement signé. |
| `offer-service/src/services/open-task.service.ts` | Applique les filtres métier au catalogue : tâches publiées, délai non dépassé, place disponible et candidatures existantes. |
| `offer-service/src/services/application.service.ts` | Gère les candidatures côté collaborateur : profil complet, anti-doublon, interdiction de postuler à sa propre tâche et retrait permis. |
| `offer-service/src/services/application-selection.service.ts` | Vérifie la propriété et les états avant acceptation, rejet ou retest ; transforme les résultats du repository en erreurs stables. |
| `offer-service/src/services/quiz.service.ts` | Lit, crée et remplace le quiz du délégueur, avec contrôle du propriétaire et verrou après le début des tentatives. |
| `offer-service/src/services/quiz-attempt.service.ts` | Ordonne les questions, contrôle l'expiration, enregistre les réponses, calcule l'état/soumission et masque les bonnes réponses. |
| `offer-service/src/services/offer-stats.service.ts` | Prépare les avis et agrégats destinés à une route interne. |
| `offer-service/src/services/contact-eligibility.service.ts` | Vérifie la relation entre candidat, candidature et tâche avant de permettre l'accès interne aux coordonnées. |
| `offer-service/src/services/profile-counter.service.ts` | Fournit les compteurs d'activité au client interne d'identité. |
| `offer-service/src/services/work-session.service.ts` | Vérifie qu'une tâche et une candidature permettent de déclarer des heures, puis empêche une déclaration incompatible ou répétée. |
| `offer-service/src/services/recommendation.service.ts` | Vérifie qu'une recommandation est rattachée à une mission achevée et respecte les règles de propriété et d'unicité. |

### Accès SQL, stockage et fonctions utilitaires

| Fichier | Objectif, problème traité et logique |
|---|---|
| `offer-service/src/repositories/offer.repository.ts` | SQL des offres : filtrage, pagination, propriété, écriture et lecture des données liées. |
| `offer-service/src/repositories/task.repository.ts` | SQL des tâches et compétences ; inclut les écritures nécessaires aux transitions de tâche. |
| `offer-service/src/repositories/attachment.repository.ts` | SQL des métadonnées de fichiers joints et des liens fichier/tâche. |
| `offer-service/src/repositories/open-task.repository.ts` | SQL du catalogue ouvert, de ses filtres, compétences et détails. |
| `offer-service/src/repositories/application.repository.ts` | SQL de lecture des candidatures et de leur contexte (tâche/offre/propriétaire). |
| `offer-service/src/repositories/application-write.repository.ts` | Écritures de candidature courantes : retrait, rejet, retest et changements associés. |
| `offer-service/src/repositories/application-selection.repository.ts` | Accepte un candidat sous transaction et verrou de tâche ; recompte les places avant de modifier les états. |
| `offer-service/src/repositories/quiz.repository.ts` | SQL des quiz, questions/options, vérification de complétude et remplacement transactionnel. |
| `offer-service/src/repositories/quiz-attempt.repository.ts` | SQL des tentatives/réponses, question courante, score serveur et état final. |
| `offer-service/src/repositories/offer-stats.repository.ts` | SQL d'agrégation des évaluations et statistiques d'un utilisateur. |
| `offer-service/src/repositories/contact-eligibility.repository.ts` | SQL qui établit si la relation de candidature permet de révéler les coordonnées. |
| `offer-service/src/repositories/profile-counter.repository.ts` | SQL pour compter l'activité de profil ; les valeurs sont dérivées des données métier existantes. |
| `offer-service/src/repositories/work-session.repository.ts` | SQL de création et lecture des séances de travail déclarées. |
| `offer-service/src/repositories/recommendation.repository.ts` | SQL de création et lecture des recommandations. |
| `offer-service/src/storage/file-storage.ts` | Contrat `FileStorage` et stockage local : sauvegarde, lecture, suppression, signature et résolution de chemin. L'interface permet de remplacer le stockage local ultérieurement. |
| `offer-service/src/utils/application-display.ts` | Convertit une ligne SQL de candidature en objet de réponse API. |
| `offer-service/src/utils/datetime.ts` | Petits calculs de dates/temps réutilisés pour comparer et présenter les échéances. |
| `offer-service/src/utils/file-signatures.ts` | Détecte le type de fichier grâce aux octets/signatures du contenu reçu. |
| `offer-service/src/utils/offer-display.ts` | Transforme les lignes et valeurs SQL d'offre en modèle de réponse. |
| `offer-service/src/utils/open-task-display.ts` | Transforme le résultat du catalogue/détail ouvert en réponse publique. |
| `offer-service/src/utils/task-display.ts` | Transforme une ligne SQL de tâche en modèle de réponse. |
| `offer-service/src/utils/validation-details.ts` | Convertit les issues Zod en détails de validation stables, par exemple champ inconnu ou format invalide. |

### Tests de `offer-service`

Les fichiers `*.spec.ts` testent soit les règles avec des dépendances simulées (**unitaires**), soit l'API avec PostgreSQL et Supertest (**intégration**). Ils documentent aussi les cas d'erreur et les limites attendues.

| Fichier | Scénarios couverts |
|---|---|
| `offer-service/tests/setup.ts` | Prépare les variables et ressources communes aux tests. |
| `offer-service/tests/unit/application-selection.service.spec.ts` | Acceptation, rejet et retest selon propriété et état de candidature. |
| `offer-service/tests/unit/application.service.spec.ts` | Création et retrait selon profil, propriétaire et doublon. |
| `offer-service/tests/unit/attachment.service.spec.ts` | Autorisations, taille, type, stockage et signature des fichiers. |
| `offer-service/tests/unit/datetime.spec.ts` | Calculs de dates/heures et cas limites temporels. |
| `offer-service/tests/unit/file-signatures.spec.ts` | Reconnaissance du type réel de fichier à partir de son contenu. |
| `offer-service/tests/unit/offer-stats.service.spec.ts` | Agrégats d'avis/statistiques. |
| `offer-service/tests/unit/offer.service.spec.ts` | Règles de création, recherche, affichage et publication d'offre. |
| `offer-service/tests/unit/open-task.service.spec.ts` | Filtrage et règles du catalogue ouvert. |
| `offer-service/tests/unit/profile-counter.repository.spec.ts` | Paramètres et résultats attendus du repository de compteurs. |
| `offer-service/tests/unit/profile-counter.service.spec.ts` | Délégation du service vers le repository de compteurs. |
| `offer-service/tests/unit/quiz-attempt.service.spec.ts` | Ordre, expiration, réponses, score et progression des tentatives. |
| `offer-service/tests/unit/quiz.service.spec.ts` | Validité, remplacement et verrouillage des quiz. |
| `offer-service/tests/unit/recommendation.service.spec.ts` | Conditions de création d'une recommandation. |
| `offer-service/tests/unit/require-auth.spec.ts` | Réponses du middleware d'authentification simulé. |
| `offer-service/tests/unit/task.service.spec.ts` | Règles de création, mise à jour et publication des tâches. |
| `offer-service/tests/unit/validate.spec.ts` | Conversion des erreurs de validation en réponses utiles. |
| `offer-service/tests/unit/work-session.service.spec.ts` | Conditions d'enregistrement d'heures de travail. |
| `offer-service/tests/integration/application-selection.spec.ts` | Concurrence et résultats de sélection persistés en base. |
| `offer-service/tests/integration/applications.spec.ts` | Parcours HTTP de candidature, propriété, rôles et transitions. |
| `offer-service/tests/integration/attachments.spec.ts` | Ajout, suppression et téléchargement avec stockage/base réels de test. |
| `offer-service/tests/integration/health.spec.ts` | Disponibilité de la route de santé. |
| `offer-service/tests/integration/internal-contact.spec.ts` | Autorisation de consulter les coordonnées par l'API interne. |
| `offer-service/tests/integration/internal-offer-stats.spec.ts` | Accès interne aux avis/statistiques. |
| `offer-service/tests/integration/internal-profile-counters.spec.ts` | Résultats de l'API interne des compteurs. |
| `offer-service/tests/integration/offers.spec.ts` | Routes et règles HTTP des offres. |
| `offer-service/tests/integration/open-tasks.spec.ts` | Liste et détail du catalogue ouvert. |
| `offer-service/tests/integration/quiz-attempts.spec.ts` | Démarrage, reprise, réponses et finalisation d'un quiz candidat. |
| `offer-service/tests/integration/quiz.spec.ts` | Lecture et remplacement du quiz en base. |
| `offer-service/tests/integration/recommendations.spec.ts` | Création HTTP et contraintes de recommandation. |
| `offer-service/tests/integration/tasks.spec.ts` | Création, modification et publication de tâches. |
| `offer-service/tests/integration/work-sessions.spec.ts` | Création HTTP de séances de travail et erreurs métier. |

## 7. `gateway` — passerelle unique

| Fichier | Objectif, problème traité et fonctions/logique |
|---|---|
| `gateway/package.json` | Scripts de développement/build/test ; aucune bibliothèque runtime tierce. |
| `gateway/pnpm-lock.yaml` | Verrouille les outils de développement. |
| `gateway/tsconfig.json` | Vérification TypeScript de la passerelle. |
| `gateway/tsconfig.build.json` | Sépare les fichiers compilés des fichiers de tests. |
| `gateway/vitest.config.ts` | Limite Vitest aux vrais tests du dossier `tests/`. |
| `gateway/.gitignore` | Ignore la sortie de compilation et les fichiers locaux. |
| `gateway/README.md` | Explique les ports, variables, démarrage et routage. |
| `gateway/src/routes.ts` | `resolveService(pathname)` cherche d'abord les motifs spécifiques de `offer-service`, ensuite ceux d'auth. Il renvoie le nom du service ou `null` ; `null` donne un 404. |
| `gateway/src/proxy-headers.ts` | `forwardRequestHeaders` copie les en-têtes utiles et retire ceux qui ne doivent pas être transférés, comme les en-têtes propres à la connexion cliente. |
| `gateway/src/server.ts` | Crée le serveur HTTP, gère `/health`, choisit l'URL cible, transfère le corps en flux, copie les réponses et convertit une panne du service cible en 502 `UPSTREAM_UNAVAILABLE`. |
| `gateway/tests/routes.spec.ts` | Vérifie que les chemins du contrat sont envoyés au bon service et que les chemins inconnus n'ont pas de destination. |
| `gateway/tests/proxy-headers.spec.ts` | Vérifie les en-têtes transmis/retirés, notamment le cas `Expect` rencontré avec certains clients Windows. |

Le routage `/me` contre `/me/offers` est un cas important : `/me` appartient à l'identité, alors que `/me/offers` appartient aux offres. Les motifs de la passerelle sont ordonnés pour éviter qu'une règle générale prenne la route du mauvais service.

## 8. `taskd-db` — schéma, migrations et scripts

Les migrations définissent la forme réelle de la base. Elles sont documentées ici pour comprendre le backend, mais ce guide ne les modifie pas. Les migrations déjà appliquées ne doivent pas être réécrites ; un changement de schéma se propose dans un nouveau fichier et demande l'accord du développeur.

| Fichier | Rôle |
|---|---|
| `taskd-db/README.md` | Démarrage PostgreSQL, migrations, seed et vérifications. |
| `taskd-db/docker-compose.yml` | Définit le conteneur PostgreSQL local de développement. |
| `taskd-db/migrations/001_extensions_schemas_helpers.sql` | Active l'extension nécessaire, crée `identity`/`offer` et la fonction commune de mise à jour des dates. |
| `taskd-db/migrations/002_offer_skills.sql` | Crée le référentiel des compétences. |
| `taskd-db/migrations/003_identity_tables.sql` | Crée comptes, rôles, sessions, tentatives de connexion, jetons, profils métier et CV. |
| `taskd-db/migrations/004_offer_core.sql` | Crée offres, tâches, compétences liées, fichiers et candidatures, avec contraintes et limites SQL. |
| `taskd-db/migrations/005_offer_quiz.sql` | Crée quiz, questions, options, tentatives et réponses. |
| `taskd-db/migrations/006_service_roles_grants.sql` | Crée les rôles PostgreSQL et limite les lectures/écritures de chaque service à ses permissions. |
| `taskd-db/migrations/007_identity_active_role.sql` | Ajoute et normalise le rôle actif de l'utilisateur. |
| `taskd-db/migrations/008_offer_statuses_reviews.sql` | Étend les états de tâche et ajoute les avis. |
| `taskd-db/migrations/009_files_50mb.sql` | Adapte la contrainte de taille des fichiers à la limite du service. |
| `taskd-db/migrations/010_profile_counters.sql` | Ajoute les données de clôture de tâche, les sessions de travail et les recommandations. |
| `taskd-db/seeds/001_dev_seed.sql` | Insère les données locales de démonstration nécessaires au parcours de test. |
| `taskd-db/tests/constraints_test.sql` | Vérifie les contraintes PostgreSQL ; utilise une transaction annulée pour ne pas garder les données d'essai. |
| `taskd-db/scripts/migrate.sh` | Applique les migrations non encore enregistrées par le runner. |
| `taskd-db/scripts/seed.sh` | Charge les données de démonstration. |
| `taskd-db/scripts/test.sh` | Lance les tests SQL de contraintes. |
| `taskd-db/scripts/reset-dev.sh` | Réinitialisation destructive de la base de développement ; ne pas lancer sans accord explicite. |

## 9. Fonctions principales : rôle, entrées et algorithmes

Cette section complète l'inventaire fichier par fichier. Les signatures ci-dessous sont volontairement simplifiées pour apprendre le rôle de chaque fonction sans recopier toutes les annotations techniques. Les contrôleurs et repositories contiennent aussi des méthodes d'adaptation et de SQL ; leur rôle est décrit dans les tableaux précédents.

### Identité et session

| Fonction | Catégorie | Ce qu'elle fait et logique employée |
|---|---|---|
| `AuthController.register`, `login`, `logout` | Transport HTTP | Lisent le DTO ou le cookie, appellent `AuthService`, puis renvoient le statut et le cookie adaptés au contrat. |
| `AuthController.forgotPassword`, `resetPassword`, `verifyEmail`, `setActiveRole` | Transport HTTP | Transmettent les demandes de jeton, de confirmation et de changement de rôle au service métier. |
| `AuthController.setSessionCookie`, `sessionCookieOptions` | Adaptation HTTP | Centralisent les options du cookie ; `HttpOnly`, `SameSite` et `Secure` limitent les risques d'accès ou d'envoi involontaire. |
| `AuthService.register` | Métier + transaction | Normalise l'email, prépare le hash bcrypt, crée un nom d'utilisateur et un jeton aléatoires, puis crée utilisateur/jeton/session dans une transaction. Une erreur annule toutes ces écritures. |
| `AuthService.login` | Métier + sécurité | Normalise l'identifiant, compte les échecs dans une fenêtre temporelle, calcule `Retry-After`, vérifie bcrypt, refuse les comptes suspendus et ouvre une session valide. |
| `AuthService.me`, `AuthService.logout` | Métier | `me` transforme un compte en profil public ; `logout` demande la révocation de la session courante. |
| `AuthService.setActiveRole` | Métier + autorisation | Vérifie d'abord que le compte possède le rôle demandé, puis met à jour le rôle actif. |
| `AuthService.publicUser` | Projection de données | Transforme le modèle interne en réponse publique et évite de transmettre le hash du mot de passe ou les colonnes internes. |
| `SessionGuard.canActivate` | Garde d'accès | Lit le cookie, appelle `SessionsService.findAndRenew`, vérifie la suspension et attache l'identifiant à la requête ; renvoie une erreur si une étape échoue. |
| `SessionsService.create` | Sécurité + SQL | Produit un jeton aléatoire, calcule son hash et ne stocke que ce hash ; accepte un client de transaction quand l'appelant en a déjà ouvert une. |
| `SessionsService.findAndRenew` | Sécurité + SQL | Hache le jeton reçu, recherche une session valide, renouvelle son échéance et fournit l'utilisateur associé. |
| `SessionsService.revoke`, `revokeAllForUser` | Sécurité + SQL | Invalident une session précise ou toutes les sessions d'un utilisateur, notamment après changement de mot de passe ou suspension. |
| `UsersRepository.findByIdentifier`, `findById` | Repository | Cherchent un utilisateur par email/nom d'utilisateur ou par UUID, avec ses rôles. |
| `UsersRepository.hasRole`, `setActiveRole` | Repository | Vérifient et mettent à jour les rôles en base ; la règle métier d'autorisation reste dans le service. |
| `UsersRepository.create`, `updatePassword`, `markEmailVerified`, `suspend`, `isSuspended` | Repository | Effectuent les écritures SQL correspondantes avec paramètres PostgreSQL. |
| `LoginAttemptsRepository.countFailures`, `oldestFailure`, `record` | Repository | Comptent les échecs récents, trouvent le plus ancien pour calculer le délai de blocage et enregistrent chaque résultat. |
| `PasswordResetService.forgot`, `reset` | Métier | La première garde une réponse neutre pour ne pas révéler si l'email existe ; la seconde consomme un jeton à durée limitée, change le hash et révoque les sessions. |
| `EmailVerificationService.verify` | Métier | Recherche un jeton valide et non consommé, puis confirme l'adresse de façon transactionnelle. |

### Profils, CV et compétences

| Fonction | Catégorie | Ce qu'elle fait et logique employée |
|---|---|---|
| `JobProfileService.list`, `create`, `update`, `remove` | Métier | Liste ou modifie les profils métier du collaborateur ; avant l'écriture, vérifie le rôle, la propriété, les doublons et le maximum autorisé. |
| `JobProfileRepository.list`, `count`, `create`, `findById`, `updateTitle`, `remove` | Repository | Lit et écrit les profils du compte identifié ; les requêtes limitent les opérations au propriétaire pour éviter l'accès à un autre compte. |
| `CvService.get` | Métier | Vérifie le rôle collaborateur, puis renvoie le CV ou une structure vide si aucun CV n'existe. |
| `CvService.save` | Métier + validation | Vérifie que les dates ne sont pas dans le futur, que les périodes sont cohérentes, que les compétences ne sont pas dupliquées et qu'elles existent dans le référentiel ; trie les expériences avant la sauvegarde. |
| `CvRepository.find`, `replace` | Repository + transaction | Lit les tables du CV ou remplace CV, expériences et compétences ensemble ; une erreur annule le remplacement complet. |
| `SkillRepository.search`, `findByIds` | Repository | Recherche une compétence ou vérifie un ensemble d'identifiants dans le catalogue partagé, en lecture seule. |
| `PublicProfileService.get` | Métier + assemblage | Vérifie que le profil demandé est celui d'un collaborateur, puis assemble CV, titre et données internes d'offres ; les coordonnées ne sont incluses que pour un délégueur autorisé. |
| `OfferContactClient.getEligibility`, `OfferStatsClient.get`, `OfferCounterClient.getByCollaborator` | Client interservice | Appellent l'API interne d'offres avec le secret partagé, valident la réponse reçue et la transforment en types attendus par l'identité. |

### Offres, tâches et pièces jointes

| Fonction | Catégorie | Ce qu'elle fait et logique employée |
|---|---|---|
| `OfferService.create`, `get`, `update`, `publish` | Métier | Vérifie le propriétaire avant les actions ; la publication exige une tâche suffisamment complète. |
| `OfferService.list` | Métier + recherche | Charge les offres, normalise la recherche sans accents, applique le filtre de statut et renvoie la page demandée. |
| `OfferService.buildOffer`, `loadContext` | Assemblage | Regroupent les requêtes/contextes nécessaires et convertissent les lignes SQL en réponse d'offre. |
| `TaskService.create` | Métier | Vérifie l'offre parente, la date limite, l'unicité du nom et la limite de tâches avant création. |
| `TaskService.get`, `update` | Métier | Vérifient l'accès au propriétaire ; `update` accepte les changements partiels et peut renvoyer la tâche inchangée si le corps est vide. |
| `TaskService.publish` | Métier + validation croisée | Vérifie échéance, niveau, budget, nombre de compétences et validité du quiz avant de changer l'état en publié. |
| `TaskService.ownedForRead`, `ownedForWrite` | Autorisation | Cherchent une tâche appartenant au délégueur ; répondent comme une ressource absente si la propriété ne correspond pas. |
| `AttachmentService.upload` | Métier + fichiers | Détecte le type réel, contrôle la limite individuelle et les totaux de la tâche, écrit le fichier et enregistre ses métadonnées. |
| `AttachmentService.remove` | Métier + fichiers | Vérifie que la pièce jointe correspond à la tâche et au propriétaire avant suppression du fichier et de sa ligne SQL. |
| `AttachmentService.downloadUrl`, `serve` | Autorisation + signature | Vérifient le rôle ou l'accès à la tâche, puis créent ou valident une signature et sa date d'expiration avant de servir le fichier. |
| `AttachmentService.canDownload`, `ownedTask` | Autorisation | Centralisent les règles d'accès du propriétaire et du collaborateur dont la tâche est ouverte ou attribuée. |
| `LocalFileStorage.save`, `read`, `remove` | Entrées/sorties fichiers | Créent, lisent ou suppriment les octets du disque derrière l'interface `FileStorage`. |
| `LocalFileStorage.sign`, `pathOf` | Sécurité fichiers | Signent les informations d'accès et résolvent le chemin de stockage ; le fichier ne doit pas être exposé par son chemin brut. |
| `file-signatures` (détection de signature) | Utilitaire | Compare les premiers octets aux signatures connues ; l'extension et le `Content-Type` déclarés par le navigateur ne suffisent pas. |

### Catalogue, candidatures et sélection

| Fonction | Catégorie | Ce qu'elle fait et logique employée |
|---|---|---|
| `OpenTaskService.list` | Métier + filtrage | Ne retient que les tâches publiées, non expirées et ayant des places ; applique recherche, compétences et pagination. |
| `OpenTaskService.get` | Métier | Prépare le détail d'une tâche ouverte et indique notamment si le collaborateur a déjà postulé. |
| `ApplicationService.apply` | Métier | Exige un profil collaborateur complet, refuse une candidature sur sa propre tâche ou un doublon, puis vérifie que la tâche est ouverte. |
| `ApplicationService.list` | Métier + autorisation | Vérifie que le délégueur possède la tâche avant de retourner les candidatures et leurs états. |
| `ApplicationService.withdraw` | Métier + transition d'état | Autorise le retrait du collaborateur seulement pour les états retirables. |
| `ApplicationService.respond` | Métier + délai | Vérifie que la candidature est sélectionnée et que le délai de réponse n'est pas dépassé, puis enregistre acceptation ou refus. |
| `ApplicationService.isOpen` | Règle de domaine | Combine état de tâche, échéance et places restantes pour déterminer si une candidature peut être déposée. |
| `ApplicationSelectionService.accept` | Métier | Contrôle d'abord la propriété, puis traduit le résultat de sélection en succès ou en erreur métier stable. |
| `ApplicationSelectionService.reject`, `retest` | Métier + états | Refuse les transitions incompatibles ; un retest exige un quiz, une candidature soumise et l'absence de retest antérieur. |
| `ApplicationSelectionRepository.accept` | SQL + transaction + verrou | Verrouille la tâche, vérifie l'état, recompte les places et met à jour la candidature. Si la dernière place est prise, passe la tâche à attribuée. |
| `ApplicationWriteRepository.create`, `withdraw`, `reject`, `respond`, `createRetest` | Repository | Écrit les transitions de candidature ; les conditions dans le `WHERE` empêchent d'appliquer une transition à un état devenu invalide. |
| `toApplication` | Projection | Convertit le résultat SQL en objet de réponse ; évite d'exposer directement les lignes PostgreSQL. |

### Quiz et tentatives

| Fonction | Catégorie | Ce qu'elle fait et logique employée |
|---|---|---|
| `QuizService.get`, `save` | Métier | Vérifie la propriété ; le remplacement est refusé si des tentatives existent afin de ne pas changer un quiz déjà commencé. |
| `QuizService.build` | Assemblage | Parcourt les lignes SQL triées et reconstruit les questions et options imbriquées. |
| `QuizRepository.isValid` | Validation SQL | Compte quiz, questions, options et bonnes réponses ; confirme les limites nécessaires avant publication. |
| `QuizRepository.replace` | SQL + transaction | Verrouille le quiz, vérifie qu'il n'est pas déjà utilisé, puis remplace ses questions et options entièrement. |
| `QuizAttemptService.start` | Métier + état | Démarre uniquement une invitation admissible et ne démarre pas une tentative déjà terminée ou en cours. |
| `QuizAttemptService.list` | Métier + projection | Classe les tentatives du collaborateur en invitations à passer, terminées ou expirées. |
| `QuizAttemptService.currentQuestion` | Métier + expiration | Reprend la tentative, finalise si le délai est dépassé et renvoie la question courante sans indiquer la bonne réponse. |
| `QuizAttemptService.answer` | Métier | Demande au repository d'enregistrer uniquement la réponse à la question attendue et traduit les résultats en erreurs publiques. |
| `QuizAttemptService.activeState`, `completedState` | Projection d'état | Construisent la réponse adaptée à une tentative en cours ou terminée, sans exposer les options secrètes. |
| `QuizAttemptRepository.startInvited` | SQL + verrou | Verrouille l'invitation et change l'état seulement si elle est encore disponible. |
| `QuizAttemptRepository.answer` | SQL + ordre | Vérifie l'état actif, l'expiration, l'identité de la question attendue et l'appartenance de l'option ; finalise après la dernière réponse. |
| `QuizAttemptRepository.finalizeIfExpired`, `finalizeNow`, `finalize` | SQL + calcul | Fixent l'état final et calculent le score côté serveur, y compris les questions non répondues comme incorrectes. |

### API internes, compteurs et passerelle

| Fonction | Catégorie | Ce qu'elle fait et logique employée |
|---|---|---|
| `OfferStatsService.get`, `OfferStatsRepository.ratingSummary`, `reviews` | Métier/SQL | Calculent la moyenne et la liste d'avis pour une cible/rôle. |
| `ContactEligibilityService.canSeeContact`, `findApplicationSummary` | Métier | Vérifient la candidature et la propriété qui justifient le partage de coordonnées. |
| `ProfileCounterService.getByCollaborator`, `ProfileCounterRepository.findByCollaborator` | Service/SQL | Renvoient les compteurs d'activité calculés depuis les tables existantes. |
| `WorkSessionService.create`, `RecommendationService.create` | Métier | Exigent les conditions de clôture et de propriété avant d'enregistrer une durée ou recommandation ; empêchent les doublons selon les contraintes du domaine. |
| `resolveService(pathname)` | Routage pur | Compare le chemin aux motifs configurés et renvoie `auth`, `offer` ou `null`. Il ne fait ni SQL ni HTTP. |
| `forwardRequestHeaders(req)` | Adaptation HTTP | Copie les en-têtes sûrs et filtre les en-têtes de connexion qui ne doivent pas passer à l'autre serveur. |
| `handle(req, res)` | Transport HTTP + réseau | Vérifie le préfixe, choisit la destination, transmet la requête en flux et relaie statut, en-têtes et corps. |
| `sendError`, `copyResponseHeaders` | Réponse HTTP | Forment une erreur stable ou recopient uniquement les en-têtes de réponse nécessaires, notamment les cookies distincts. |

## 10. Questions techniques fréquentes

### Pourquoi séparer route, contrôleur, service et repository ?

Chaque couche a une raison de changer différente. Une route change quand l'URL évolue ; un contrôleur quand la forme HTTP évolue ; un service quand une règle métier change ; un repository quand le stockage change. Cette séparation évite de placer tout le projet dans une seule fonction.

### Pourquoi certains fichiers sont `*.spec.ts` ?

Ce sont des tests Vitest. Les tests unitaires vérifient une règle isolément ; les tests d'intégration vérifient que plusieurs composants fonctionnent ensemble, souvent avec la vraie base PostgreSQL. Un test vert est une preuve sur les scénarios testés, pas une preuve mathématique qu'aucun défaut n'existe.

### Pourquoi le backend utilise deux frameworks ?

`auth-service` a été conservé en NestJS selon une décision de projet déjà enregistrée. `offer-service` a été construit avec Express et Zod. La passerelle est du Node.js natif. Il s'agit d'une différence d'architecture existante, pas d'une recommandation d'ajouter un troisième framework.

### Pourquoi les requêtes SQL ont `$1`, `$2` ?

Les valeurs sont envoyées séparément du texte SQL. PostgreSQL les traite comme des données, et non comme du code SQL. Cela évite l'injection SQL et permet de réutiliser correctement les requêtes.

### Comment le front sait-il quel service reçoit une route ?

Le front appelle la passerelle. `gateway/src/routes.ts` associe le chemin au service. Le contrat OpenAPI et les tests de routage vérifient cette frontière.

### Pourquoi `auth-service` n'envoie-t-il pas directement toutes les requêtes à la base ?

Les accès SQL restent dans les repositories et chaque service possède des permissions limitées. Pour vérifier une session côté offres, il appelle l'API interne d'identité au lieu de lire la table des sessions lui-même.

### Où se trouvent les vrais secrets ?

Les fichiers `.env` locaux ne font pas partie de ce guide et ne doivent pas être copiés dans Git. Le fichier `.env.example` ne contient que les noms et exemples non sensibles ; les vraies valeurs doivent être fournies localement ou par l'environnement de déploiement.

## 11. Commandes de vérification

À lancer depuis chaque dossier de service dans PowerShell :

```powershell
Set-Location C:\Users\ADMIN\Desktop\Projet_Taskd\backend_TaskD\auth-service
pnpm test
pnpm run build
pnpm run lint
```

Les tests e2e d'identité nécessitent aussi une base disponible et une configuration `DATABASE_URL` appropriée :

```powershell
pnpm run test:e2e
```

Vérifications `offer-service` :

```powershell
Set-Location C:\Users\ADMIN\Desktop\Projet_Taskd\backend_TaskD\offer-service
pnpm typecheck
pnpm test
pnpm build
```

Vérifications de la passerelle :

```powershell
Set-Location C:\Users\ADMIN\Desktop\Projet_Taskd\backend_TaskD\gateway
pnpm typecheck
pnpm test
pnpm build
```

Les scripts PostgreSQL `.sh` sont prévus pour Git Bash ou WSL ; `docker compose` peut être lancé depuis PowerShell. N'exécute pas `reset-dev.sh` pour une simple vérification.

## 12. Limites à garder en tête

- L'envoi des emails est en mémoire pour le développement ; il faut un fournisseur réel pour une livraison de production.
- La passerelle ne remplace pas un reverse proxy de production avec contrôle de débit et durcissement réseau.
- Le code utilise des réponses neutres pour certains compteurs tant que les données ne constituent pas une source fiable.
- Le guide décrit les fichiers backend suivis et utiles à la compréhension. Il ne recopie pas les secrets `.env`, les répertoires `node_modules`, les fichiers compilés `dist` ni le contenu mécanique de `pnpm-lock.yaml`.
- Les descriptions de fichiers résument leur responsabilité ; pour une décision précise, le code, le contrat OpenAPI et les migrations restent les sources à relire.
