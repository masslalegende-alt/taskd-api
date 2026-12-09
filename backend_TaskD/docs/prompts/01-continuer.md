# Prompt 01 — Continuer le travail (à réutiliser à chaque étape)

À utiliser au début de chaque nouvelle session, en mode **Build** (ou en mode **Plan** si tu veux d'abord voir le plan).

```text
Lis AGENTS.md puis docs/ETAT_AVANCEMENT.md. Nous travaillons uniquement sur le backend.

1. Dis-moi en 5 lignes où nous en sommes (dernière étape terminée, étape suivante, décisions en attente).
2. Prends l'étape : <NUMÉRO ET TITRE DE L'ÉTAPE, ex. « Étape 2 — POST /auth/register »>. Le détail est dans docs/prompts/02-etapes.md.
3. Avant d'écrire du code, annonce ton plan : la liste des fichiers que tu vas créer ou modifier, et ce que contient chacun. Attends mon « ok ».
4. Après mon « ok », réalise l'étape, explique chaque notion nouvelle en une phrase, puis lance toi-même pnpm typecheck et pnpm test.
5. Termine par le RAPPORT DE FIN D'ÉTAPE défini dans AGENTS.md (§8), mets à jour docs/ETAT_AVANCEMENT.md, propose un message de commit, puis arrête-toi.

Ne fais pas d'autre étape que celle demandée.
```

## Reprise après une pause ou un problème

```text
Lis AGENTS.md et docs/ETAT_AVANCEMENT.md. Regarde l'état réel du code (git status, git diff --stat, pnpm typecheck, pnpm test) et fais-moi un rapport : qu'est-ce qui est fini, qu'est-ce qui est à moitié fait, qu'est-ce qui est cassé ? Ne modifie rien. Propose le chemin le plus court pour reprendre.
```
