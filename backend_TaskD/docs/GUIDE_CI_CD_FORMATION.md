# TaskD — Guide CI/CD pour la formation

Dernière mise à jour : 16 décembre 2026  
Périmètre de ce guide : préparation du serveur, dépôt backend et CI backend.  
Ce guide distingue les étapes réalisées des étapes encore à faire. Il ne contient
aucune clé privée, aucun mot de passe ni aucun jeton.

## 1. Objectif de la formation

Le but est d'apprendre à valider automatiquement le code puis, dans une étape
suivante, à le déployer automatiquement sur un serveur Ubuntu.

- **CI (intégration continue)** : à chaque changement de code, GitHub exécute
  les vérifications, tests et compilations.
- **CD (déploiement continu)** : après une CI réussie, GitHub déploie la version
  validée sur le serveur.
- **Serveur VPS** : machine Linux accessible à distance par SSH.
- **Conteneur Docker** : environnement isolé qui exécute un service.
- **Docker Compose** : outil qui démarre plusieurs conteneurs ensemble.
- **Clé de déploiement GitHub** : clé SSH qui permet au serveur de lire un dépôt
  privé. Elle ne sert pas à connecter GitHub Actions au serveur.

À ce jour, la **CI du backend fonctionne**. Le commit `583f3b8` a été poussé sur
`main`, vérifié par GitHub Actions et récupéré sur le serveur. Le CD et le
déploiement complet de TaskD ne sont pas encore configurés.

## 2. Architecture visée

Le dépôt privé `masslalegende-alt/taskd-api`, branche `main`, contient le
backend complet :

- `auth-service` : comptes et sessions ;
- `offer-service` : offres, tâches, candidatures et quiz ;
- `gateway` : point d'entrée de l'API ;
- `taskd-db` : PostgreSQL, migrations et données de développement ;
- `deploy` : Docker Compose et modèles de configuration.

Le dépôt frontend retenu pour ce déploiement est
`marcelalle-dev/tasd_frontend`, celui qui a été cloné et vérifié sur le serveur.
Le dossier local `taskd-web` pointe vers un autre dépôt et ne sera pas utilisé
pour ce déploiement.

La répartition de ports envisagée sur le serveur est :

| Port hôte | Usage prévu                         |
| --------- | ----------------------------------- |
| 3012      | Site web                            |
| 3013      | Passerelle API                      |
| 3014–3015 | Réservés, pas utilisés actuellement |

Lors de la vérification, les ports 3000–3003 et 3028–3029 étaient déjà en écoute
sur le serveur ; Docker affichait des conteneurs d'autres groupes sur les ports
3000–3003. Les ports 3012–3015 n'écoutaient pas à ce moment-là.
Le serveur étant partagé, ne pas arrêter ni modifier les services des autres
groupes.

## 3. Préparation déjà effectuée

### Accès au serveur

La connexion a été testée depuis PowerShell avec la clé SSH personnelle gardée
sur le PC :

```powershell
ssh -i "$env:USERPROFILE\.ssh\taskd_deploy_prod" -o IdentitiesOnly=yes ubuntu@<IP_DU_SERVEUR>
```

Le serveur a été identifié comme Ubuntu 22.04.5. Docker, Docker Compose et Git
sont installés. Les versions rapportées pendant la formation sont Docker
29.1.0, Docker Compose 5.8.1 et Git 2.34.1.

### Accès GitHub depuis le serveur

Des clés de déploiement ont été créées sur le serveur pour accéder à des dépôts
privés. Une clé de déploiement est limitée au dépôt où elle est ajoutée :
chaque dépôt privé distinct nécessite donc son propre accès. Seule la clé
publique se transmet au propriétaire du dépôt ; le fichier sans `.pub` reste
privé sur le serveur.

Le dépôt `TaskD-backend` cloné au début contenait un service d'authentification
NestJS isolé. Son README précise que les comptes et les sessions sont conservés
en mémoire et disparaissent au redémarrage. Ce dépôt n'est donc pas le backend
complet visé par ce guide. Après vérification que son clone local était propre,
le dossier correspondant sur le serveur a été supprimé ; le dépôt GitHub n'a
pas été supprimé.

### Dépôt backend complet

Le dépôt privé `masslalegende-alt/taskd-api` était vide. Le code local complet a
été envoyé vers sa branche `main` depuis PowerShell :

```powershell
cd C:\Users\ADMIN\Desktop\TaskD\taskd-api
git push -u origin main
```

Le push a réussi. Le modèle `.gitignore` exclut les fichiers `.env` ; seuls les
fichiers `.env.example` sans secrets sont versionnés. Une clé SSH dédiée a
ensuite été ajoutée au dépôt et testée depuis le serveur : GitHub a confirmé
l'accès à `masslalegende-alt/taskd-api`. Le clone complet est maintenant présent
dans `~/groupe-2/taskd-api`, sur `main`, au commit `2d7fdd3`.

Pour récupérer cette mise à jour, la clé privée du serveur a été fournie
explicitement à SSH, car aucun agent SSH n'était actif :

```bash
GIT_SSH_COMMAND='ssh -i ~/.ssh/taskd_api_readonly -o IdentitiesOnly=yes' git pull --ff-only origin main
```

La demande de phrase secrète de cette clé est normale lors de cette connexion
interactive. Cette clé sert au serveur pour lire GitHub ; elle ne permet pas à
GitHub Actions de se connecter au serveur.

## 4. CI backend mise en place

Le workflow se trouve dans
[`.github/workflows/backend-ci.yml`](../../.github/workflows/backend-ci.yml).
Il se lance sur les pull requests vers `main`, les push vers `main` touchant le
backend ou le déploiement, et peut aussi être lancé manuellement depuis GitHub
Actions.

Pour chacun des trois services, le workflow :

1. utilise Node.js 24.13.0 et pnpm 12.14.0 ;
2. installe les versions du fichier de verrouillage avec
   `pnpm install --frozen-lockfile` ;
3. exécute les contrôles de code et les tests unitaires ;
4. compile le service.

Les contrôles ont été exécutés localement avant l'ajout du workflow :

| Service         | Contrôles                            | Résultat local                                        |
| --------------- | ------------------------------------ | ----------------------------------------------------- |
| `auth-service`  | lint, 30 tests unitaires, build      | Réussi ; le lint signale des avertissements existants |
| `offer-service` | typecheck, 77 tests unitaires, build | Réussi                                                |
| `gateway`       | typecheck, 12 tests, build           | Réussi                                                |

Le premier lancement GitHub Actions du commit `fef3c8614efc2dad261f4d2f88176918af4bcbad`
a terminé avec succès :

<https://github.com/masslalegende-alt/taskd-api/actions/runs/49690687139>

La CI du commit `2d7fdd3` a également terminé avec succès :

<https://github.com/masslalegende-alt/taskd-api/actions/runs/49696409975>

La CI du commit `583f3b8`, qui corrige les Dockerfiles, a aussi terminé avec
succès :

<https://github.com/masslalegende-alt/taskd-api/actions/runs/49742636789>

Les tests e2e et les tests d'intégration nécessitant PostgreSQL ne sont pas
encore exécutés par cette CI. La CI valide donc les contrôles, tests unitaires
et builds définis dans le workflow, pas encore tous les scénarios avec une
base PostgreSQL.

## 5. Vérification du frontend à ce jour

Sur le serveur, Node.js 22.24.0 et npm 10.9.9 ont été installés pour l'utilisateur
`ubuntu`. Dans `~/groupe-2/tasd_frontend`, la commande `npm ci` a terminé avec
succès.

La commande suivante a aussi été exécutée :

```bash
npm audit --omit=dev
```

Résultat rapporté : **0 vulnérabilité dans les dépendances de production**.
L'installation initiale avait signalé des vulnérabilités dans l'ensemble des
dépendances, notamment de développement ; aucun `npm audit fix` n'a été lancé.

Les commandes `npm run lint` et `npm run build` ont ensuite réussi sur ce clone.
Next.js a compilé le site et généré les 14 routes. La vérification locale du
clone est donc réussie pour le lint et le build.

Le dépôt GitHub `marcelalle-dev/tasd_frontend` ne contient pas encore de
workflow GitHub Actions. La CI automatisée du frontend n'est donc pas en place.
Le dossier local `taskd-web` pointe vers un autre dépôt
(`masslalegende-alt/taskd-web`) et n'est pas la source retenue pour le
déploiement prévu.

## 6. Pourquoi le CD n'est pas encore activé

La CI backend vérifie le code, mais ne se connecte pas au serveur et ne lance
aucun conteneur. Avant d'ajouter le CD, il faut encore :

1. préparer la CI du dépôt frontend retenu, `marcelalle-dev/tasd_frontend` ;
2. ajouter une clé SSH dédiée pour que GitHub Actions se connecte au serveur ;
   cette clé est différente des clés utilisées par le serveur pour lire GitHub ;
3. décider quel utilisateur Linux limité sera utilisé pour le déploiement ;
4. créer `deploy/.env` directement sur le serveur avec des secrets réels, sans
   les committer ni les transmettre dans le chat ;
5. publier la passerelle sur le port hôte 3013, puis vérifier que le port est
   accessible depuis l'extérieur sans ouvrir les ports des services internes ;
6. préparer le conteneur frontend sur le port 3012 et l'intégrer à
   l'orchestration — Dockerfile, standalone Next.js et CI frontend sont
   maintenant préparés dans le dépôt `marcelalle-dev/tasd_frontend` ;
7. configurer un domaine et HTTPS pour l'authentification en production.

Le fichier Compose backend expose maintenant la passerelle sur `3013:8080` et
utilise le nom de projet `groupe-2` dans les commandes. Sur le VPS, la commande
suivante a terminé sans erreur avec le modèle `.env.example` :

```bash
docker compose -p groupe-2 --env-file deploy/.env.example -f deploy/compose.yml config --quiet
```

Cette vérification valide la configuration Compose, mais ne construit pas les
images et ne démarre aucun conteneur. Le fichier `deploy/.env` avec de vrais
secrets n'est pas encore prêt ; les domaines et HTTPS restent à décider. La
base de données reste prévue pour être accessible uniquement dans le réseau
Docker.

Le premier essai de construction des images sur le VPS a échoué pendant
`pnpm install` avec `ERR_PNPM_IGNORED_BUILDS`. Les Dockerfiles ne copiaient pas
`pnpm-workspace.yaml`, qui contient les règles `allowBuilds`, avant
l'installation des dépendances. Le correctif a été publié dans le commit
`583f3b8`, puis récupéré sur le VPS. Le build Compose s'est ensuite terminé avec
succès pour les images `groupe-2-auth-service`, `groupe-2-offer-service` et
`groupe-2-gateway` (environ 73 secondes). Aucun conteneur TaskD n'a été démarré.

L'authentification utilise un cookie sécurisé en production. Une mise en ligne
par IP en HTTP ne constitue donc pas une configuration de production complète ;
le domaine et HTTPS restent à décider.

## 7. Adapter le guide du formateur au groupe 2

Le guide fourni par le formateur décrit une chaîne complète avec deux branches,
deux environnements, des ports dédiés, une sauvegarde de la base et un retour
arrière. C'est une référence utile, mais plusieurs valeurs et étapes décrivent
un autre groupe et ne doivent pas être reprises telles quelles.

| Sujet                            | Situation réelle du groupe 2                                                                                                                                                                                                                                                                                |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Branches et automatisation       | Le dépôt backend utilise actuellement `main` seulement. La CI vérifie les push et les pull requests vers `main`, mais aucun job CD ne déploie sur le serveur. La branche `develop` et les environnements séparés ne sont pas configurés.                                                                    |
| Nom de projet et ports           | Les commandes utilisent `groupe-2`. La passerelle API est prévue sur `3013`; le site est prévu sur `3012`. Les ports `3000` à `3003` du guide formateur ne sont pas nos ports de déploiement. PostgreSQL n'est pas publié sur l'hôte.                                                                       |
| Clés SSH                         | La clé dédiée utilisée par le serveur pour accéder au dépôt GitHub est distincte de la future clé permettant à GitHub Actions d'accéder au serveur. Cette dernière n'est pas configurée. Ne jamais copier une clé privée dans le dépôt ou le chat.                                                          |
| Domaine et pare-feu              | Les URL du site et de l'API ne sont pas encore décidées. Sur ce serveur partagé, ne pas modifier le pare-feu, Nginx ou les services d'autres groupes sans accord de l'administrateur. La joignabilité externe des ports devra être vérifiée avec lui.                                                       |
| Images et reprise après incident | Les trois images backend ont été construites avec succès sur le VPS après correction des Dockerfiles. Aucun service n'a été démarré. Une sauvegarde automatique avant migration, une vérification de santé intégrée au CD et une procédure de retour à la version précédente restent à concevoir et tester. |
| Tests et couverture              | Les commandes et seuils de couverture du guide formateur sont propres à son autre configuration. Notre CI exécute les tests unitaires et les builds décrits plus haut ; elle ne lance pas encore les tests d'intégration PostgreSQL ni n'impose ces seuils de couverture.                                   |
| Frontend                         | `marcelalle-dev/tasd_frontend` est le dépôt retenu et son build a été vérifié sur le serveur. Son workflow CI, son conteneur et son intégration à Compose restent à préparer.                                                                                                                               |

Avant d'activer le CD, il reste donc à décider les domaines HTTPS, intégrer le
frontend, créer `deploy/.env` uniquement sur le serveur, préparer un accès
GitHub Actions-vers-serveur séparé, puis tester sauvegarde, santé et retour
arrière. La configuration Compose a été validée sur le VPS, mais aucun conteneur
TaskD n'a encore été démarré sur ce serveur.

## 8. Observer le déploiement quand il sera prêt

Après configuration du fichier `.env` et démarrage du projet avec le nom
Compose `groupe-2`, les commandes suivantes permettront de surveiller **les
services TaskD**. Elles ne sont à lancer qu'une fois le déploiement configuré :

```bash
docker compose --env-file deploy/.env -p groupe-2 -f deploy/compose.yml ps
docker compose --env-file deploy/.env -p groupe-2 -f deploy/compose.yml logs -f --tail 100
docker stats --filter name=groupe-2
curl http://localhost:3013/health
```

`ps` affiche l'état des conteneurs, `logs` montre les messages des services et
`stats` montre leur consommation de ressources. Dans GitHub, l'onglet
**Actions** affiche l'état des vérifications CI.

## 9. Résumé à présenter au professeur

> Nous avons préparé un serveur Ubuntu avec Docker Compose, séparé les clés
> d'accès aux dépôts privés, publié le backend complet dans un dépôt GitHub
> privé et configuré GitHub Actions pour contrôler les trois services backend.
> Sur chaque push vers `main`, GitHub installe les dépendances verrouillées,
> lance les vérifications, les tests unitaires et les builds. La CI a réussi
> sur le commit `2d7fdd3`, et la configuration Compose a été vérifiée sur le
> VPS sans lancer de conteneur. Le dépôt frontend officiel est identifié, mais
> sa CI et son intégration au déploiement restent à préparer. Le CD backend,
> les domaines HTTPS, l'accès SSH réservé au déploiement, les sauvegardes et le
> retour arrière ne sont pas encore en place.
