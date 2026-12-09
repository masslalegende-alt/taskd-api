# Prompt 00 — Démarrage : audit et rapport de niveau

À utiliser UNE FOIS, au tout début, en mode **Plan** (touche Tab : l'agent lit mais ne modifie rien).

```text
Lis AGENTS.md, puis docs/ETAT_AVANCEMENT.md, puis docs/taskd-api-contract.openapi.yaml, puis les fichiers de taskd-db/migrations.

Contexte : nous travaillons UNIQUEMENT sur le backend de TaskD. Je suis débutant : explique tout en français simple. Ne fais aucun code, ne modifie aucun fichier, ne lance aucune commande qui écrit quelque chose.

Mission : fais l'audit de l'existant et écris-moi un RAPPORT DE NIVEAU. Explore les dossiers identity-service, auth-service (s'il existe), offer-service (s'il existe), taskd-db et docs.

Le rapport contient, dans cet ordre :
1. Ce qui existe : l'arborescence réelle (dossiers et fichiers importants), en une phrase par élément.
2. Le contenu de auth-service : est-ce un début de code, un doublon d'identity-service, ou autre chose ? Ne le supprime pas et ne le déplace pas : propose seulement ce qu'on pourrait en faire.
3. Conformité à la structure de AGENTS.md : ce qui est bien placé, ce qui ne l'est pas.
4. Routes du contrat : un tableau avec chaque opération du contrat et son état (non commencée, partielle, implémentée), avec le fichier qui l'implémente s'il existe.
5. Base de données : confirme que les noms de tables et de colonnes du contrat correspondent aux migrations, et liste tout écart.
6. Tests et qualité : y a-t-il des tests, un script typecheck, un fichier .env.example, un .gitignore correct ?
7. Problèmes ou risques repérés (sécurité, secrets, structure).
8. Étape recommandée : laquelle des étapes du tableau de docs/ETAT_AVANCEMENT.md est la prochaine, et pourquoi.

Style : phrases courtes, un exemple quand une notion est technique. N'affirme rien que tu n'as pas vérifié dans les fichiers : écris « non vérifié » quand c'est le cas.

À la fin, arrête-toi. Je te dirai ensuite d'enregistrer ce rapport dans docs/ETAT_AVANCEMENT.md.
```

## Ensuite

Relis le rapport. S'il te convient, repasse en mode **Build** (Tab) et envoie :

```text
Le rapport est validé. Mets à jour docs/ETAT_AVANCEMENT.md avec ce que tu as constaté (tableau des routes, état des étapes, problèmes connus). Ne modifie aucun autre fichier. Montre-moi le résultat puis arrête-toi.
```
