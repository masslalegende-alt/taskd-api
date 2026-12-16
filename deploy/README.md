# Déploiement du backend TaskD

Ce guide prépare la base et les services API sur une machine où Docker Compose
est installé. PostgreSQL reste uniquement accessible à l'intérieur du réseau
Docker.

## 1. Préparer les secrets

Depuis `C:\Users\ADMIN\Desktop\TaskD\taskd-api`, copie le modèle :

```powershell
Copy-Item deploy\.env.example deploy\.env
```

Ouvre `deploy\.env` et remplace toutes les valeurs `replace-with-...` et les
deux domaines d'exemple. Pour créer une valeur aléatoire avec Node.js, exécute
plusieurs fois :

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Utilise une valeur différente pour chaque mot de passe et jeton. Ne partage
jamais `deploy\.env` et ne l'ajoute pas à Git.

## 2. Créer la base

```powershell
docker compose -p groupe-2 --env-file deploy\.env -f deploy\compose.yml up -d db
```

Le compte `taskd` sert uniquement aux opérations d'administration et aux
migrations. Les services applicatifs utilisent séparément `identity_service`
et `offer_service`.

## 3. Appliquer le schéma et activer les rôles

```powershell
docker compose -p groupe-2 --env-file deploy\.env -f deploy\compose.yml run --rm migrate
docker compose -p groupe-2 --env-file deploy\.env -f deploy\compose.yml run --rm configure-roles
```

La première commande applique les migrations dans l'ordre et mémorise celles
déjà exécutées. La deuxième donne un mot de passe aux rôles de service, créés
par les migrations en mode sans connexion.

## 4. Construire et démarrer les services

```powershell
docker compose -p groupe-2 --env-file deploy\.env -f deploy\compose.yml up -d --build
docker compose -p groupe-2 --env-file deploy\.env -f deploy\compose.yml ps
```

La passerelle est publiée sur le port `3013`. Le port PostgreSQL `5432` n'est
pas publié sur la machine hôte.

Le site est publié sur le port `3012`. Son contexte Docker attend le clone
`~/groupe-2/tasd_frontend` à côté du dépôt `~/groupe-2/taskd-api`. Le build
utilise `TASKD_API_ORIGIN=http://gateway:8080`, l'adresse interne de la
passerelle dans le réseau Compose.

## 5. Vérifier la passerelle

```powershell
Invoke-RestMethod http://localhost:3013/health
```

Pour consulter les journaux :

```powershell
docker compose -p groupe-2 --env-file deploy\.env -f deploy\compose.yml logs --tail 100
```
