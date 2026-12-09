# Fiche pour l'oral — TaskD backend

## Résumé en 10 points

1. TaskD met en relation un délégueur qui publie une tâche et un collaborateur qui postule.
2. Le contrat d'API est le document frontière avec le frontend : 38 chemins, 45 opérations.
3. Le backend est coupé en deux services : identité (`auth-service`, port 3001) et offres (`offer-service`, port 3002).
4. La base PostgreSQL est unique, mais chaque service n'écrit que dans son schéma : `identity` ou `offer`.
5. Les routes sont sous `/api/v1`, les identifiants sont des UUID, les montants des entiers XOF et les dates ISO 8601.
6. Une session est un cookie `HttpOnly` valable 7 jours ; seul le hash SHA-256 du jeton est stocké.
7. Les mots de passe sont hachés avec bcrypt ; cinq échecs de connexion en 15 minutes bloquent le compte.
8. `offer-service` ne lit pas `identity.sessions` : il appelle une route interne de `auth-service` avec un secret partagé.
9. Les règles complexes (publication, verrou de la dernière place, quiz, expiration) sont dans les services, pas dans les contrôleurs.
10. À la fin, les deux services passent build et tests : 30 unitaires + 27 e2e pour l'identité, 125 pour les offres.

## Dix questions du jury et réponses

**1. Pourquoi deux services et une seule base ?**
Pour séparer les responsabilités tout en gardant les données cohérentes. Chaque service écrit dans son schéma ; le schéma `offer` est lu en lecture seule par l'identité pour les compétences.

**2. Comment `offer-service` sait-il qui est connecté ?**
Il transmet le cookie à `GET /api/v1/internal/session` de `auth-service`, avec l'en-tête `x-internal-token`. Pas de lecture directe de `identity.sessions`.

**3. Qu'est-ce qu'une transaction ?**
C'est un groupe d'écritures qui réussissent toutes ou qui sont toutes annulées. Exemple : créer une candidature et sa première tentative de quiz.

**4. Pourquoi un verrou sur la dernière place ?**
Sans verrou, deux délégueurs pourraient tous les deux voir la place libre et sélectionner deux personnes. Avec `SELECT ... FOR UPDATE`, le deuxième attend et reçoit 409 `NO_PLACES_LEFT`.

**5. Comment empêcher la triche au quiz ?**
Le serveur envoie les options sans `is_correct`, impose l'ordre des questions et calcule le score en SQL. Le client n'envoie jamais de score.

**6. Que se passe-t-il quand le temps du quiz est écoulé ?**
La tentative est soumise automatiquement avec les réponses déjà données ; les questions sans réponse comptent comme fausses. La candidature passe de `pending_quiz` à `submitted`.

**7. Pourquoi le statut d'une offre n'est-il pas stocké ?**
Il se déduit des tâches. Stocker le statut créerait un risque de désaccord avec les tâches réelles.

**8. Comment protéger un fichier téléchargé ?**
Le serveur crée un lien signé avec une date d'expiration de 15 minutes. Le type du fichier est vérifié sur son contenu réel, pas sur son extension.

**9. Qu'est-ce qu'une requête paramétrée ?**
On écrit `WHERE id = $1` et on passe la valeur séparément, jamais concaténée dans la chaîne SQL. Cela empêche l'injection SQL.

**10. Quelles limites restent connues ?**
Il ne reste pas de point fonctionnel connu : les compteurs sont alimentés par la clôture des tâches, les sessions de travail et les recommandations. Restent deux limites techniques documentées : le contrat n'est pas validé par un parseur YAML automatique et chaque service n'a pas encore de pipeline de déploiement.

## Schéma texte : parcours d'une requête

```text
Frontend
  │  POST /api/v1/tasks/42/applications  + cookie taskd_session
  ▼
Routes (application-collaborator.routes.ts)
  │  requireAuth() → requireRole('collaborator')
  ▼
Middleware requireAuth
  │  GET auth-service /api/v1/internal/session  (x-internal-token)
  ▼
Contrôleur (application.controller.ts)
  │  lit le corps zodé, appelle UN service, répond
  ▼
Service (application.service.ts)
  │  vérifie profil complet, doublon, tâche ouverte, quiz
  ▼
Repository (application-write.repository.ts)
  │  INSERT INTO offer.applications ...  ($1, $2, $3)
  ▼
PostgreSQL (schéma offer)
  │  ligne créée + tentative de quiz si nécessaire
  ▼
Réponse JSON 201 { application, quiz_attempt }
```

Les couches ont des rôles distincts : la route choisit qui peut appeler, le contrôleur traduit HTTP, le service décide des règles, le repository parle à la base. Une erreur remonte sous la forme `{ "error": { "code", "details", "correlation_id" } }`.
