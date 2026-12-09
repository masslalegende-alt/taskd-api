# taskd-db — base PostgreSQL de TaskD

Base unique partagée par les microservices. Deux schémas : `identity` (comptes,
rôles, sessions, profils, CV) et `offer` (compétences, offres, tâches,
candidatures, quiz, avis). Chaque service n'écrit que dans son schéma.

## Démarrer en local (Windows, PowerShell)

Le conteneur s'appelle `taskd-db`, la base `taskd`, l'utilisateur de
développement `taskd` / `taskd` (mot de passe **de développement uniquement**).

```powershell
cd taskd-db
docker compose up -d
$env:DATABASE_URL = "postgres://taskd:taskd@localhost:5432/taskd"
```

Les scripts `.sh` s'exécutent avec Git Bash ou WSL, depuis le dossier `taskd-db`.

## Appliquer les migrations

```bash
./scripts/migrate.sh
```

Une migration = un fichier SQL. Le runner mémorise les noms déjà appliqués dans
`public.schema_migrations`. Chaque fichier est appliqué dans une transaction :
si une instruction échoue, rien n'est enregistré.

Les migrations `001` à `009` sont déjà appliquées : **ne jamais les modifier**.
Pour un changement de schéma, proposer une nouvelle migration `010` et attendre
l'accord du développeur.

## Charger les données de démonstration

```bash
./scripts/seed.sh
```

Le seed est réservé au développement : il crée les comptes ci-dessous avec le
mot de passe `Password123`, un CV, une offre, une tâche publiée, une candidature
et un quiz. Il utilise des UUID fixes parce que les tests de contraintes les
attendent. On peut le relancer sans créer de doublons.

| Email | Rôle | UUID |
|---|---|---|
| `kofi@example.com` | delegator | `11111111-1111-4111-8111-111111111111` |
| `awa@example.com` | collaborator | `22222222-2222-4222-8222-222222222222` |
| `yao@example.com` | les deux | `33333333-3333-4333-8333-333333333333` |

## Vérifier les contraintes

```bash
./scripts/test.sh
```

Le script joue 16 tests de contraintes, puis annule tout avec
`ROLLBACK` : la base reste inchangée. Il faut avoir appliqué les migrations **et**
le seed avant de le lancer.

## Rôles des services

Les rôles PostgreSQL `identity_service` et `offer_service` existent mais sont
créés en `NOLOGIN` : ils ne peuvent pas se connecter tant qu'un administrateur ne
leur donne pas un mot de passe, à injecter ensuite via `DATABASE_URL` dans le
`.env` de chaque service. Le mot de passe ne doit jamais être écrit dans un
fichier versionné.

## Remarques

- `./scripts/reset-dev.sh` supprime les schémas de développement : ne l'utiliser
  qu'après accord explicite.
- Les montants sont des entiers en XOF, les identifiants publics sont des UUID.
- Une écriture qui touche plusieurs tables se fait dans une seule transaction.
