# CAHIER DES CHARGES

# TaskD

**Plateforme web de délégation de tâches**

Spécifications fonctionnelles, user stories, architecture, qualité, sécurité et livrables d'un projet réel de développement logiciel.

| Élément | Valeur |
|---------|--------|
| **Projet** | TaskD — plateforme de délégation de tâches |
| **Nature** | Cahier des charges pédagogique — projet de conception logicielle |
| **Version** | 1.0 |
| **Date** | 7 octobre 2026 |
| **Auteur** | David DOSSEH — Architecte Logiciel, Fondateur de IWEY School SARL |

---

## Fiche du document

| Élément | Valeur |
|---------|--------|
| **Titre** | Cahier des charges — TaskD (délégation de tâches) |
| **Émetteur** | IWEY School SARL |
| **Auteur** | David DOSSEH, Architecte Logiciel, Fondateur de IWEY School SARL |
| **Version** | 1.0 |
| **Date** | 7 octobre 2026 |
| **Destinataires** | Étudiants en charge du projet, lead technique, accompagnateur Paterne |
| **Source** | Maquette Figma « TaskD » (page « interface ») |
| **Usage** | Document pédagogique : apprentissage des bonnes pratiques de conception et de développement logiciel |

### Historique des versions

| Version | Date | Auteur | Modifications |
|---------|------|--------|---------------|
| 1.0 | 07/10/2026 | David DOSSEH | Première version diffusée |

## Comment lire ce document
Les sections 1 à 3 posent le contexte et le périmètre. Les sections 4 et 5 décrivent les
fonctionnalités sous forme de user stories, chacune avec ses critères d'acceptation. Les
sections 6 à 9 fixent les règles de gestion, les exigences techniques et la stratégie de tests. Les
sections 10 à 14 couvrent les points ouverts, les livrables, la mise en production, la sécurité et
l'organisation des équipes. La section 15 décrit les phases du projet, le suivi et l'évaluation des
étudiants.
Les valeurs signalées comme « proposition » sont à confirmer avant le démarrage du
développement.

## Sommaire

1. Présentation du projet
2. Acteurs et rôles
3. Périmètre : écrans de la maquette
4. User stories issues de la maquette
    4.1 Accueil et vitrine
    4.2 Authentification et compte
    4.3 Profil et CV du collaborateur
    4.4 Création d'offre et de tâches
    4.5 Gestion des offres et sélection
    4.6 Recherche d'offres et candidature
    4.7 Tests de compétences
    4.8 Suivi et historique

5. User stories complémentaires recommandées
    5.1 Exécution et suivi des tâches
    5.2 Paiement sécurisé (séquestre)
    5.3 Communication et notifications
    5.4 Confiance, avis et litiges
    5.5 Compte et sécurité
    5.6 Gestion avancée des offres et des tests
    5.7 Back-office administrateur
    5.8 Récapitulatif des user stories

# 6. Règles de gestion et cycle de vie

# 7. Exigences non fonctionnelles

# 8. Stack technique et architecture
    8.1 Découpage en microservices
    8.2 Règles d'architecture
    8.3 Conception collaborative de la base de données unique

# 9. Stratégie de tests et assurance qualité
    9.1 Pourquoi des tests unitaires
    9.2 Pourquoi des tests d'intégration
    9.3 Répartition attendue
    9.4 Écriture en Given / When / Then
    9.5 Rapport de couverture de code
    9.6 Traçabilité et définition de « terminé »

# 10. Incohérences et points à clarifier

# 11. Lotissement et livrables
    11.1 Analyse et conception UML
    11.2 Conception des données (MERISE)
    11.3 Développement et documentation technique
    11.4 Tests et qualité
    11.5 Recette

# 12. Environnements, graduation et mise en production
    12.1 Les trois environnements
    12.2 Règles de graduation
    12.3 Répartition des responsabilités
    12.4 Stratégie de mise en production

# 13. Sécurité dès la conception (security by design)

    13.1 Principes à appliquer
    13.2 La sécurité à chaque étape du projet
    13.3 Mesures de sécurité imposées
    13.4 Tests de sécurité et d'intrusion dans le pipeline CI/CD

# 14. Organisation des équipes étudiantes
    14.1 Composition d'une mini-équipe
    14.2 Répartition du travail entre mini-équipes
    14.3 Coordination du groupe

# 15. Déroulement du projet, suivi et évaluation
    15.1 Phases et livrables
    15.2 Planning de réalisation sur 6 mois (Scrum)
    15.3 Suivi
    15.4 Évaluation individuelle
    15.5 Grille de notation

# 1. Présentation du projet

TaskD est une plateforme web qui met en relation des personnes ou entreprises qui veulent
déléguer des tâches (les « délégueurs ») et des professionnels qui veulent les réaliser contre
rémunération (les « collaborateurs »). Son slogan dans la maquette est « Déléguez facilement les
tâches n'importe quand et n'importe où ».
Source. Ce cahier des charges est déduit de la maquette Figma « TaskD » (page « interface »,
une vingtaine d'écrans desktop 1440 px). Les user stories de la section 4 sont visibles dans la
maquette. Celles de la section 5 sont recommandées pour rendre le produit exploitable.
Maquette Figma : TaskD — page « interface »
Objectifs du produit
- Permettre à un délégueur de publier une offre découpée en une ou plusieurs tâches, avec
   budget, deadline, compétences et pièces jointes.
- Permettre à un collaborateur de trouver des tâches qui correspondent à ses compétences et
   d'y postuler.
- Aider le délégueur à choisir le bon collaborateur grâce à un quiz de compétences, un
   profil/CV et des avis.
- Sécuriser les paiements entre les deux parties (promesse « Transaction sécurisée » de la
   page d'accueil).

Contexte cible. Les montants sont exprimés en XOF et le partenaire MTN apparaît en pied de
page : le marché visé est l'Afrique de l'Ouest (UEMOA), avec paiement Mobile Money à prévoir.
 IMPORTANT — Version web d'abord, version mobile ensuite. Le présent projet porte
 uniquement sur la version web de TaskD. La version mobile de l'application (application à
 installer sur smartphone) ne fait pas partie de ce projet : elle sera réalisée après la livraison
 de la version web, dans un projet distinct.
 La version web doit néanmoins s'afficher correctement dans le navigateur d'un smartphone
 (affichage adaptatif, section 7). Les API REST développées pour le web seront réutilisées par
 la future application mobile : elles doivent donc rester indépendantes de l'interface web.

# 2. Acteurs et rôles

La maquette distingue deux parcours connectés : celui du délégueur et celui du collaborateur.
Un même compte pourrait jouer les deux rôles (voir section 10).

 Acteur             Description                                                                     Présent
                                                                                                    dans la
                                                                                                    maquette

 Visiteur           Internaute non connecté qui consulte la page d'accueil et peut s'inscrire ou    Oui
                    se connecter

 Délégueur («       Crée des offres et des tâches, définit les compétences et le budget, crée       Oui
 offreur »)         un quiz, évalue et sélectionne les candidats

 Collaborateur («   Complète son profil et son CV, parcourt les offres, passe le quiz, postule et   Oui
 postulant »)       réalise les tâches

 Administrateur     Gère les utilisateurs, les compétences, la modération, les litiges et les       Non,
                    paiements                                                                       recommandé

# 3. Périmètre : écrans de la maquette

La maquette couvre 20 écrans et 4 fenêtres modales, répartis en six modules. Deux barres de
navigation existent une fois connecté : « Mes offres · Trouver un postulant · Suivi de tâches ·
Historiques » côté délégueur, et « Mes offres · Mes tests · Suivi de tâches · Historiques » côté
collaborateur, avec messagerie, notifications et avatar.

 Module                       Contenu principal

 Accueil                      Hero, boutons « Déléguer une tâche » et « Trouver une tâche », bénéfices,
                              partenaires, témoignages, pied de page

 Authentification             Inscription : nom, prénoms, téléphone, email, profession, mot de passe

 Authentification             Connexion : nom d'utilisateur ou email, mot de passe

 Profil collaborateur         « Complétez votre profil » : un ou plusieurs profils métier

 Profil collaborateur         « Créer votre CV » : fonction, expériences, compétences, biographie

 Création d'offre             Créer une offre : nom, budget général (XOF), ajout de tâches

 Création de tâche            Étape Tâches : nom, description, deadline
 (assistant en 4 étapes)

 Création de tâche            Étape Pièces jointes : glisser-déposer jpg, png, pdf, docx, ppt

 Création de tâche            Étape Compétences : tags, niveau, fourchette de budget

 Création de tâche            Étape Tests : questions à choix multiples, bonne réponse

 Gestion des offres           Liste de mes offres, recherche, « Poster une offre », filtres en cours / en
 (délégueur)                  attente / terminés

 Gestion des offres           Détail d'une offre, onglets par tâche, liste des candidats avec score du quiz et
 (délégueur)                  note

 Gestion des offres           Profil candidat : stats, score quiz, avis, CV, boutons Accepter, Nouveau quiz,
 (délégueur)                  Refuser

 Recherche d'offres           Liste d'offres, recherche, filtres par compétence, Voir plus, Postuler
 (collaborateur)

 Recherche d'offres           Détail d'offre : délégueur, budget, deadline, pièces jointes, avis, Postuler
 (collaborateur)

 Tests                        Passage du quiz chronométré (Quiz 9/15) et page de score (65/100)

 Modales                      Tâche créée ; sélection pour une offre (Accepter/Annuler) ; collaborateur
                              ajouté ; annonce du quiz

Hors périmètre
- La version mobile de l'application. Elle sera réalisée après la livraison de la version web et
   ne doit pas être développée dans le cadre de ce projet. Aucune user story de ce document
   ne concerne l'application mobile.

# 4. User stories issues de la maquette

Les fonctionnalités sont décrites en user stories. Chaque user story comporte une section «
Critères d'acceptation » rédigée en phrases simples : ce sont les conditions vérifiables qui
doivent toutes être remplies pour que la story soit acceptée en recette. Chaque critère donne
lieu à au moins un test automatisé, dont l'intitulé est écrit en Given / When / Then (section 9).
Le projet compte 55 user stories : 25 issues de la maquette (section 4) et 30 complémentaires
(section 5). Leur récapitulatif par module, priorité et lot figure en section 5.8.
Format d'une user story
- **Profil(s)** : qui peut réaliser l'action.
- Récit : « En tant que …, je veux …, afin de … ».
- Priorité MoSCoW : M = indispensable, S = important, C = souhaitable.
- Lot de livraison : 1 (MVP), 2 (Confiance) ou 3 (Croissance), voir section 11.
- Critères d'acceptation : liste exhaustive de règles vérifiables, en phrases simples, couvrant
   le cas nominal, les erreurs de saisie, les droits d'accès et les cas limites.

Profils utilisés

 Profil                       Définition

 Visiteur                     Internaute non connecté

 Délégueur                    Utilisateur connecté qui publie des offres et des tâches

 Collaborateur                Utilisateur connecté qui postule et réalise des tâches

 Utilisateur connecté         Délégueur ou collaborateur

 Administrateur               Membre de l'équipe TaskD avec accès au back-office

 Système                      Traitement automatique de la plateforme (tâche planifiée, webhook)

## 4.1 Accueil et vitrine

 US-01 Découvrir la plateforme
**Profil(s)** : Visiteur, Utilisateur connecté · **Priorité** : M · **Lot** : 1

 En tant que visiteur, je veux une page d'accueil qui présente TaskD et ses deux usages, afin de
 savoir si la plateforme répond à mon besoin.
**Critères d\'acceptation**

- La page d'accueil est accessible sans connexion.
- Elle affiche le message principal, les boutons « Déléguer une tâche » et « Trouver une tâche
   », les trois bénéfices (qualité de travail, optimisation des tâches, transaction sécurisée), les
   logos partenaires, les témoignages et le pied de page.
- Un visiteur qui clique sur « Déléguer une tâche » arrive sur l'inscription avec le rôle
   délégueur présélectionné.
- Un visiteur qui clique sur « Trouver une tâche » arrive sur l'inscription avec le rôle
   collaborateur présélectionné.

- Un délégueur connecté qui clique sur « Déléguer une tâche » arrive directement sur la
   création d'offre.
- Un collaborateur connecté qui clique sur « Trouver une tâche » arrive directement sur la liste
   des offres.
- Les boutons « Se connecter » et « S'inscrire » de l'en-tête sont visibles pour un visiteur et
   remplacés par le menu connecté pour un utilisateur connecté.
- Le carrousel de témoignages fait défiler les témoignages suivants au clic sur la flèche ; la
   flèche est masquée s'il y a deux témoignages ou moins.
- Les témoignages et logos partenaires proviennent de la base de données, pas du code.
- La page s'affiche correctement sur mobile (largeur 360 px), tablette et ordinateur, sans
   défilement horizontal.
- Toutes les images ont un texte alternatif.

 US-02 Consulter les pages d'information
**Profil(s)** : Visiteur, Utilisateur connecté · **Priorité** : S · **Lot** : 1

 En tant que visiteur, je veux accéder aux pages À propos, Fonctionnement, Confidentialité et
 CGU, afin de faire confiance à la plateforme avant de m'inscrire.
**Critères d\'acceptation**

- Chaque lien du pied de page (Qui sommes-nous, Ce que nous proposons, Fonctionnement,
   Nouveauté, Confidentialité et sécurité, Conditions d'utilisation, Informations supplémentaires,
   Devis d'échange) ouvre une page existante.
- Les pages d'information sont accessibles connecté ou non.
- Les icônes Facebook, LinkedIn et Twitter ouvrent les pages TaskD dans un nouvel onglet.
- Le formulaire d'inscription affiche un lien vers les CGU et la politique de confidentialité.
- Le copyright du pied de page affiche le nom TaskD et l'année en cours, calculée
   automatiquement.

## 4.2 Authentification et compte

 US-03 S'inscrire comme délégueur
**Profil(s)** : Visiteur · **Priorité** : M · **Lot** : 1

 En tant que visiteur, je veux créer un compte délégueur, afin de publier mes premières tâches.
**Critères d\'acceptation**

- Le formulaire demande nom, prénoms, téléphone, email, profession et mot de passe ; tous
   les champs sont obligatoires.
- L'utilisateur doit cocher l'acceptation des CGU pour pouvoir valider.
- L'email doit avoir un format valide et ne pas être déjà utilisé ; sinon le message « Cet email
   est déjà associé à un compte » s'affiche et aucun compte n'est créé.
- Le téléphone doit être au format international (ex. +229 suivi de 8 ou 10 chiffres) ; sinon le
   champ est signalé en erreur.
- Le mot de passe contient au moins 8 caractères, dont au moins une lettre et un chiffre ; la
   règle non respectée est affichée dès que l'utilisateur quitte le champ.
- Le mot de passe est masqué par défaut et peut être affiché avec une icône œil.

- Les espaces en début et fin de champ sont supprimés ; l'email est enregistré en minuscules.
- Le mot de passe est stocké haché, jamais en clair, et n'apparaît dans aucune réponse de
   l'API ni aucun journal.
- À la validation, le compte est créé avec le rôle délégueur, un email de confirmation est
   envoyé et l'utilisateur est connecté et redirigé vers « Mes offres ».
- Le bouton « S'inscrire » est désactivé pendant l'envoi pour éviter une double création.
- Les erreurs de saisie s'affichent sous chaque champ concerné, sans effacer les autres
   valeurs saisies.
- Le lien « Déjà inscrit ? Connectez-vous ici » mène à la page de connexion.

 US-04 S'inscrire comme collaborateur
**Profil(s)** : Visiteur · **Priorité** : M · **Lot** : 1

 En tant que visiteur, je veux créer un compte collaborateur, afin de postuler aux tâches
 publiées.
**Critères d\'acceptation**

- Le formulaire et ses règles de validation sont identiques à ceux de US-03.
- Le bouton de validation s'intitule « Continuer » ; au clic, le compte est créé avec le rôle
   collaborateur et l'utilisateur arrive sur « Complétez votre profil ».
- Un collaborateur dont le profil n'a aucun profil métier ni CV peut parcourir les offres mais ne
   peut pas postuler ; le bouton « Postuler » le renvoie vers la complétion du profil.
- Un bandeau « Profil incomplet » reste affiché tant que le profil n'est pas complété.
- L'utilisateur peut quitter la complétion du profil et la reprendre plus tard sans perdre ce qu'il a
   enregistré.

 US-05 Se connecter
**Profil(s)** : Visiteur · **Priorité** : M · **Lot** : 1

 En tant qu'utilisateur inscrit, je veux me connecter avec mon email ou mon nom d'utilisateur,
 afin d'accéder à mon espace.
**Critères d\'acceptation**

- L'utilisateur peut se connecter avec son email ou son nom d'utilisateur, sans tenir compte
   des majuscules dans l'email.
- Avec des identifiants corrects, il est redirigé vers « Mes offres » de son rôle, ou vers la page
   privée qu'il avait demandée avant la connexion.
- Avec un identifiant inconnu ou un mot de passe erroné, le même message « Identifiants
   incorrects » s'affiche, sans préciser lequel est faux.
- Après 5 échecs consécutifs en 15 minutes, le compte est bloqué pendant 15 minutes et un
   message l'indique.
- Un compte suspendu par un administrateur ne peut pas se connecter et un message de
   suspension s'affiche.
- La session expire après 7 jours d'inactivité ; l'utilisateur doit alors se reconnecter.
- Le jeton de session est stocké dans un cookie sécurisé (HttpOnly, Secure), inaccessible au
   JavaScript de la page.
- Le bouton « Se connecter » est désactivé tant que les deux champs ne sont pas remplis.

- Le lien « Pas encore inscrit ? Inscrivez-vous ici » mène à l'inscription ; un lien « Mot de passe
   oublié » mène à US-40.
- La déconnexion, depuis le menu de l'avatar, invalide la session côté serveur et ramène à
   l'accueil.

 US-06 Naviguer dans son espace
**Profil(s)** : Délégueur, Collaborateur · **Priorité** : M · **Lot** : 1

 En tant qu'utilisateur connecté, je veux une barre de navigation adaptée à mon rôle, afin
 d'accéder rapidement à mes fonctions.
**Critères d\'acceptation**

- Un délégueur voit le menu : Mes offres, Trouver un postulant, Suivi de tâches, Historiques.
- Un collaborateur voit le menu : Mes offres, Mes tests, Suivi de tâches, Historiques.
- Les deux voient à droite l'icône de messagerie, la cloche de notifications et leur avatar.
- La messagerie et la cloche affichent un badge avec le nombre d'éléments non lus, masqué
   quand il vaut zéro.
- L'entrée du menu correspondant à la page courante est mise en évidence.
- Le clic sur l'avatar ouvre un menu : Mon profil, Paramètres, Déconnexion.
- Le clic sur le logo TaskD ramène à la page d'accueil connectée du rôle.
- Un visiteur qui ouvre une page privée par son URL est redirigé vers la connexion, puis
   ramené à cette page après connexion.
- Un utilisateur qui ouvre une page réservée à l'autre rôle voit une page « Accès non autorisé
   », et l'API correspondante répond 403.
- Sur mobile, le menu se replie dans un bouton « hamburger ».

## 4.3 Profil et CV du collaborateur

 US-07 Déclarer ses profils métier
**Profil(s)** : Collaborateur · **Priorité** : M · **Lot** : 1

 En tant que collaborateur, je veux ajouter un ou plusieurs profils métier, afin d'être trouvé pour
 les bonnes tâches.
**Critères d\'acceptation**

- Le bouton « Ajouter un profil » ajoute un champ ; l'intitulé saisi (3 à 80 caractères) apparaît
   numéroté dans la liste.
- Un collaborateur peut déclarer jusqu'à 5 profils métier ; au-delà, le bouton d'ajout est
   désactivé.
- Deux profils identiques (sans tenir compte des majuscules) ne peuvent pas coexister.
- Chaque profil peut être déplié pour être modifié, ou supprimé après confirmation.
- Le profil supprimé disparaît aussi du profil public.
- Le bouton « Suivant » est refusé tant qu'aucun profil n'est saisi, avec un message explicite.
- Le premier profil de la liste est le titre affiché sous le nom sur le profil public et les cartes
   candidat.
- « Précédent » ramène à l'étape d'avant sans perte des données enregistrées.

 US-08 Créer son CV
**Profil(s)** : Collaborateur · **Priorité** : M · **Lot** : 1

 En tant que collaborateur, je veux renseigner ma fonction, mes expériences, mes compétences
 et ma biographie, afin de convaincre les délégueurs.
**Critères d\'acceptation**

- Le CV comprend une fonction, une biographie (2 000 caractères maximum), une ou plusieurs
   expériences et une ou plusieurs compétences.
- Une expérience comporte un nom, un mois et une année de début, un mois et une année de
   fin et une activité ; le nom et la date de début sont obligatoires.
- Une date de fin antérieure à la date de début, ou une date dans le futur, empêche
   l'enregistrement avec un message d'erreur.
- Une expérience sans date de fin est considérée en cours et s'affiche « … – Aujourd'hui ».
- Une compétence comporte un nom, choisi dans le référentiel des compétences (US-51), et
   une fonction ou un contexte d'usage.
- « Ajouter une expérience » et « Ajouter une compétence » ajoutent un bloc vide sans effacer
   les blocs existants ; chaque bloc peut être supprimé.
- Les expériences s'affichent de la plus récente à la plus ancienne.
- « Enregistrer » sauvegarde tout le CV ; un message confirme la sauvegarde.
- Si l'utilisateur quitte la page avec des modifications non enregistrées, une confirmation lui est
   demandée.
- Les compétences du CV sont utilisées pour les suggestions d'offres et la recherche de
   postulants (US-46).

 US-09 Consulter un profil public
**Profil(s)** : Délégueur, Collaborateur (son propre profil) · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux consulter le profil complet d'un collaborateur, afin d'évaluer sa
 fiabilité.
**Critères d\'acceptation**

- Le profil affiche photo, nom, titre, nombre de tâches réalisées, nombre de recommandations,
   heures de travail, score du dernier quiz lié à la tâche consultée, portfolio (expériences et
   formation) et avis.
- Le nombre de tâches réalisées compte uniquement les tâches clôturées ; il est calculé, pas
   saisi.
- La note moyenne affichée est arrondie à une décimale, accompagnée du nombre d'avis.
- Les avis sont triés du plus récent au plus ancien ; chacun affiche auteur, fonction, note, date
   et commentaire.
- Sans avis, la zone indique « Aucun avis pour le moment ».
- « Télécharger CV » génère un PDF contenant les informations du CV.
- L'email et le téléphone ne sont visibles que par un délégueur dont une tâche a reçu la
   candidature de ce collaborateur ; sinon ils sont masqués.
- Les boutons « Accepter », « Nouveau quiz » et « Refuser » n'apparaissent que si le profil est
   ouvert depuis une candidature (US-17).
- Un collaborateur peut consulter son propre profil tel que le voient les délégueurs.
- « Retour » ramène à la page précédente.

## 4.4 Création d'offre et de tâches

 US-10 Créer une offre
**Profil(s)** : Délégueur · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux créer une offre avec un nom et un budget général, afin de
 regrouper les tâches d'un même projet.
**Critères d\'acceptation**

- Seul un utilisateur ayant le rôle délégueur peut créer une offre ; l'API répond 403 pour tout
   autre rôle.
- Le nom de l'offre est obligatoire (5 à 120 caractères).
- Le budget général comprend une devise (XOF par défaut) et un montant minimum et
   maximum, entiers et strictement positifs.
- Le budget minimum doit être strictement inférieur au maximum ; sinon une erreur s'affiche
   sous le champ budget.
- Au clic sur « Ajouter une tâche », l'offre est enregistrée avec le statut brouillon et l'assistant
   de création de tâche s'ouvre.
- Une offre en brouillon n'est visible que par son auteur.
- Une offre ne peut être publiée que si elle contient au moins une tâche complète ; sinon le
   message « Ajoutez au moins une tâche » s'affiche.
- Une offre peut contenir jusqu'à 10 tâches.
- La date de création et l'auteur de l'offre sont enregistrés automatiquement.

 US-11 Décrire une tâche (étape 1/4)
**Profil(s)** : Délégueur · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux nommer, décrire et dater une tâche, afin que les collaborateurs
 comprennent le travail attendu.
**Critères d\'acceptation**

- L'indicateur de progression affiche les quatre étapes (Tâches, Pièces jointes, Compétences,
   Tests) ; l'étape courante est mise en évidence et les étapes validées sont cochées.
- Le nom de la tâche est obligatoire (5 à 120 caractères) et unique au sein de l'offre.
- La description est obligatoire (30 à 5 000 caractères) et un compteur de caractères est
   affiché.
- La deadline est obligatoire, choisie avec un sélecteur de date, et doit être au moins le
   lendemain de la date du jour.
- « Suivant » reste sur l'étape et signale chaque champ invalide tant que les règles ne sont pas
   respectées.
- « Suivant » enregistre la tâche en brouillon avant de passer à l'étape suivante, pour ne rien
   perdre en cas de fermeture.
- « Précédent » ramène à l'étape d'avant avec les valeurs déjà saisies.
- Un brouillon de tâche interrompu peut être repris depuis « Mes offres ».

 US-12 Joindre des fichiers (étape 2/4)
**Profil(s)** : Délégueur · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux joindre des documents à une tâche, afin de transmettre le
 cahier des charges ou les ressources au collaborateur.
**Critères d\'acceptation**

- L'utilisateur peut ajouter des fichiers par glisser-déposer ou avec le bouton « Ajouter un
   fichier ».
- Seuls les formats jpg, png, pdf, docx, ppt et pptx sont acceptés ; le format est vérifié côté
   serveur sur le contenu réel du fichier, pas seulement sur son extension.
- Un fichier qui dépasse la taille maximale (proposition : 30 Mo par fichier, 100 Mo par tâche)
   est refusé avec un message indiquant la limite.
- Une tâche accepte au maximum 10 pièces jointes.
- Chaque fichier affiche une vignette (image) ou une icône (document), son nom, sa taille et
   une barre de progression pendant l'envoi.
- En cas d'échec réseau, le fichier est marqué en erreur avec un bouton « Réessayer ».
- La croix d'un fichier le retire de la tâche et du stockage.
- Les fichiers sont stockés hors de la base de données ; la base n'en garde que les
   métadonnées (nom, type, taille, chemin).
- Les pièces jointes ne sont téléchargeables que par des utilisateurs connectés.
- Cette étape est facultative : « Suivant » fonctionne sans fichier.

 US-13 Définir compétences, niveau et budget (étape 3/4)
**Profil(s)** : Délégueur · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux préciser les compétences, le niveau et la fourchette de budget
 d'une tâche, afin d'attirer les bons profils.
**Critères d\'acceptation**

- Les compétences proposées proviennent du référentiel géré par l'administrateur (US-51).
- Un clic sur un tag l'ajoute au champ « Compétences recherchées » ; la croix d'un tag le
   retire.
- Au moins une compétence et au plus 8 sont requises.
- Le niveau requis est obligatoire et choisi dans une liste : Débutant, Intermédiaire, Confirmé,
   Expert.
- Le budget de la tâche comprend une devise et un montant minimum et maximum, entiers,
   strictement positifs, avec minimum strictement inférieur au maximum.
- La « Plage du budget » se met à jour en direct au format « XOF 30 000 - 60 000 », avec
   séparateur de milliers.
- La devise de la tâche est la même que celle de l'offre.
- Si la somme des budgets maximum des tâches dépasse le budget maximum de l'offre, un
   avertissement s'affiche sans bloquer.
- « Précédent » et « Suivant » conservent les choix effectués.

 US-14 Créer le quiz d'une tâche (étape 4/4)
**Profil(s)** : Délégueur · **Priorité** : S · **Lot** : 2

 En tant que délégueur, je veux créer un quiz à choix multiples, afin de mesurer le niveau des
 candidats avant de les retenir.
**Critères d\'acceptation**

- Le quiz est facultatif : le délégueur peut publier la tâche sans quiz.
- « Ajouter une question » crée une question vide dans la liste latérale ; la question
   sélectionnée est mise en évidence.
- Un quiz contient de 1 à 30 questions.
- Chaque question a un énoncé obligatoire (10 à 500 caractères) et de 2 à 6 options ajoutées
   avec le bouton « Option ».
- Exactement une option par question est marquée « Correct ».
- Deux options identiques dans une même question sont refusées.
- Une question peut être supprimée depuis la liste latérale ; les questions restantes sont
   renumérotées.
- « Terminer » est refusé tant qu'une question est invalide ; chaque question en erreur est
   signalée dans la liste.
- Quand le quiz est valide, « Terminer » publie la tâche et affiche la modale « Félicitation »
   avec « Ajouter une tâche », « Ajouter une offre » et « Plus tard ».
- Une fois qu'au moins un candidat a passé le quiz, celui-ci ne peut plus être modifié, pour
   garder des scores comparables.

## 4.5 Gestion des offres et sélection

 US-15 Lister et filtrer mes offres
**Profil(s)** : Délégueur · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux retrouver mes offres par recherche et par statut, afin de piloter
 mes projets.
**Critères d\'acceptation**

- La liste n'affiche que les offres du délégueur connecté ; l'API ne renvoie jamais les offres
   d'un autre délégueur.
- Les offres sont triées de la plus récente à la plus ancienne, 5 par page ; « Voir plus » charge
   les 5 suivantes et disparaît quand il n'y en a plus.
- Chaque carte affiche image, titre, description tronquée, compétences, budget, deadline la
   plus proche, nombre de tâches et nombre de candidatures.
- La recherche filtre sur le nom et la description, sans tenir compte des majuscules ni des
   accents, après 2 caractères saisis.
- Le menu des statuts filtre les offres en cours, en attente ou terminées, selon la règle 11 de la
   section 6.
- Recherche et filtre de statut se combinent.
- Sans aucune offre, la page affiche un message et le bouton « Poster une offre ».
- « Poster une offre » ouvre la création d'offre (US-10) ; « Ajouter une tâche » sur une offre
   ouvre l'assistant pour cette offre.

 US-16 Consulter une offre et ses candidats
**Profil(s)** : Délégueur (propriétaire de l'offre) · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux voir le détail d'une offre et les candidats de chaque tâche, afin
 de comparer les profils.
**Critères d\'acceptation**

- Seul le propriétaire de l'offre peut voir ses candidats ; tout autre utilisateur reçoit une
   réponse 403 de l'API.
- L'en-tête affiche nom, description, budget, deadline et nombre de tâches encore disponibles.
- Un onglet par tâche permet de passer d'une tâche à l'autre ; le premier onglet est ouvert par
   défaut.
- Chaque carte candidat affiche photo, nom, titre, note moyenne, nombre d'avis, extrait de
   présentation, score du quiz et bouton « Voir plus ».
- La jauge de score est rouge sous 50, orange de 50 à 64 et verte à partir de 65 ; sans quiz, la
   jauge est masquée.
- Les candidats sont triés par score décroissant, puis par date de candidature.
- Les candidatures refusées sont masquées par défaut et visibles avec un filtre.
- Sans candidat, l'onglet affiche « Aucune candidature pour le moment ».
- « Voir plus » ouvre le profil du candidat (US-09) dans le contexte de cette tâche.

 US-17 Accepter, refuser ou retester un candidat
**Profil(s)** : Délégueur (propriétaire de l'offre) · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux décider du sort d'une candidature depuis le profil du candidat,
 afin d'attribuer la tâche au bon collaborateur.
**Critères d\'acceptation**

- Seul le propriétaire de l'offre peut accepter, refuser ou retester un candidat.
- « Accepter » demande une confirmation et la saisie du montant convenu (US-29), puis fait
   passer la candidature à « retenue » et la tâche à « Attribuée » en attente de la réponse du
   collaborateur.
- « Refuser » demande une confirmation, peut recevoir un motif facultatif et fait passer la
   candidature à « refusée ».
- « Nouveau quiz » n'apparaît que si la tâche a un quiz ; il envoie au candidat une invitation à
   repasser le test, et le nouveau score remplace l'ancien.
- Un candidat ne peut être retesté qu'une fois par tâche.
- Le candidat est notifié de chaque décision (in-app et email).
- Une candidature refusée ne peut plus être acceptée.
- Quand toutes les places de la tâche sont attribuées, « Accepter » est désactivé pour les
   autres candidats.
- Deux clics simultanés sur « Accepter » pour deux candidats ne peuvent pas dépasser le
   nombre de places (contrôle transactionnel côté serveur).

 US-18 Répondre à une sélection
**Profil(s)** : Collaborateur · **Priorité** : M · **Lot** : 1

 En tant que collaborateur retenu, je veux accepter ou décliner la tâche, afin de m'engager en
 connaissance de cause.

**Critères d\'acceptation**

- Le collaborateur retenu reçoit une notification et un email.
- La modale « Félicitation » indique le nom du délégueur, le nom de l'offre, la tâche et le
   montant convenu, avec les boutons « Accepter » et « Annuler ».
- « Accepter » confirme l'engagement : le délégueur est notifié et invité à payer en séquestre
   (US-30).
- « Annuler » décline la tâche : la candidature passe à « déclinée », la place se libère et la
   tâche revient à « En sélection ».
- Sans réponse dans les 48 heures, le système annule la sélection et notifie les deux parties.
- La réponse reste possible depuis « Suivi de tâches » si la modale a été fermée.
- Seul le collaborateur concerné peut répondre ; l'API répond 403 pour tout autre utilisateur.

 US-19 Ajouter un collaborateur à sa niche de travail
**Profil(s)** : Délégueur · **Priorité** : S · **Lot** : 3

 En tant que délégueur, je veux enregistrer un collaborateur dans ma niche de travail, afin de le
 solliciter à nouveau facilement.
**Critères d\'acceptation**

- Le bouton « Ajouter à ma niche » n'apparaît que sur le profil d'un collaborateur avec qui le
   délégueur a clôturé au moins une tâche.
- L'ajout affiche la modale « Vous venez d'ajouter un collaborateur à votre niche de travail ».
- Un collaborateur déjà présent dans la niche ne peut pas y être ajouté une seconde fois ; le
   bouton devient « Dans ma niche ».
- Le délégueur peut consulter la liste de sa niche et en retirer un collaborateur.
- Le collaborateur est notifié de son ajout.

## 4.6 Recherche d'offres et candidature

 US-20 Parcourir les offres ouvertes
**Profil(s)** : Collaborateur · **Priorité** : M · **Lot** : 1

 En tant que collaborateur, je veux parcourir et filtrer les offres ouvertes, afin de trouver des
 tâches adaptées à mes compétences.
**Critères d\'acceptation**

- La liste n'affiche que les tâches publiées, non annulées, dont la deadline n'est pas dépassée
   et qui ont encore au moins une place disponible.
- Les offres sur invitation (US-47) ne sont visibles que des collaborateurs invités.
- Chaque carte affiche titre, image, description tronquée, compétences, budget, deadline, nom
   du délégueur et les boutons « Voir plus » et « Postuler ».
- Les offres sont triées de la plus récente à la plus ancienne, 10 par page, avec « Voir plus ».
- La recherche par mot-clé porte sur le titre, la description et les compétences, sans tenir
   compte des majuscules ni des accents.
- Les filtres de compétence se cumulent : plusieurs filtres actifs affichent les offres demandant
   au moins une des compétences sélectionnées ; un filtre actif est mis en évidence et peut être
   désactivé.

- Les filtres et la recherche sont conservés dans l'URL, pour pouvoir partager ou recharger la
   page.
- Sans résultat, le message « Aucune offre ne correspond à votre recherche » s'affiche avec
   un bouton pour effacer les filtres.
- Sur une offre où il a déjà postulé, le bouton affiche « Candidature envoyée » et est désactivé.

 US-21 Consulter le détail d'une offre
**Profil(s)** : Collaborateur · **Priorité** : M · **Lot** : 1

 En tant que collaborateur, je veux voir tout le détail d'une offre et la réputation du délégueur,
 afin de décider si je postule.
**Critères d\'acceptation**

- La page affiche titre, image, description complète, compétences voulues, niveau requis, nom
   du délégueur, budget, deadline et nombre de places restantes.
- La zone « Pièces jointes » liste les fichiers avec une icône de téléchargement ; le
   téléchargement passe par un lien signé valable 15 minutes.
- La zone « Notes et avis de collaboration » affiche la note moyenne du délégueur, le nombre
   d'avis et les avis reçus de ses collaborateurs.
- La page indique si la tâche comporte un quiz, et son nombre de questions.
- Une offre inexistante, annulée ou en brouillon affiche une page « Offre introuvable »
   (réponse 404 de l'API).
- « Retour » ramène à la liste avec les filtres conservés.
- « Postuler » suit les règles de US-22.

 US-22 Postuler à une tâche
**Profil(s)** : Collaborateur (profil complété) · **Priorité** : M · **Lot** : 1

 En tant que collaborateur, je veux postuler à une tâche, afin d'être considéré par le délégueur.
**Critères d\'acceptation**

- Seul un collaborateur au profil complété peut postuler ; sinon il est renvoyé vers la
   complétion du profil.
- Le collaborateur peut joindre un message de motivation facultatif (1 000 caractères
   maximum).
- Sur une tâche sans quiz, la candidature est enregistrée immédiatement et le délégueur est
   notifié.
- Sur une tâche avec quiz, la modale « Quiz test » annonce le test et son nombre de
   questions ; « Okay » lance le quiz (US-23) et la candidature n'est transmise qu'après sa
   soumission.
- Un collaborateur ne peut postuler qu'une fois par tâche ; l'API répond 409 pour une seconde
   tentative et la base l'interdit par une contrainte d'unicité.
- Il est impossible de postuler à une tâche dont on est le délégueur.
- Il est impossible de postuler à une tâche clôturée, annulée, complète ou dont la deadline est
   dépassée.
- Un collaborateur peut retirer sa candidature tant qu'elle n'a pas été retenue.

## 4.7 Tests de compétences

 US-23 Passer le quiz d'une tâche
**Profil(s)** : Collaborateur (candidat) · **Priorité** : M · **Lot** : 2

 En tant que candidat, je veux répondre au quiz question par question, afin de prouver mes
 compétences.
**Critères d\'acceptation**

- Le quiz affiche une question à la fois, le compteur (ex. « Quiz 9/15 ») et le minuteur.
- La durée par défaut est d'une minute par question ; elle peut être modifiée par le délégueur
   (US-45).
- Le minuteur est calculé à partir de l'heure de début enregistrée par le serveur, pas par le
   navigateur.
- Une seule option peut être sélectionnée par question ; « Suivant » est désactivé tant
   qu'aucune option n'est choisie.
- Chaque réponse est enregistrée côté serveur au clic sur « Suivant » ; il est impossible de
   revenir à une question précédente.
- Les données envoyées au navigateur ne contiennent jamais la bonne réponse.
- À l'expiration du minuteur, le quiz est soumis automatiquement ; les questions sans réponse
   comptent comme fausses.
- Un rechargement de page reprend à la question en cours, sans remettre le minuteur à zéro.
- Un candidat ne peut passer le quiz d'une tâche qu'une fois, sauf invitation « Nouveau quiz »
   (US-17).

 US-24 Connaître son score
**Profil(s)** : Collaborateur (candidat) · **Priorité** : M · **Lot** : 2

 En tant que candidat, je veux connaître mon score à la fin du quiz, afin d'estimer mes chances.
**Critères d\'acceptation**

- Le score est le pourcentage de bonnes réponses, arrondi à l'entier le plus proche, affiché sur
   100 (ex. 10 bonnes réponses sur 15 donnent 67/100).
- Le score est calculé par le serveur uniquement.
- L'écran de résultat affiche le badge, le score et le texte expliquant le seuil indicatif de 50 %.
- Les boutons « Retour à l'accueil » et « Retour aux offres » mènent aux pages
   correspondantes.
- Dès la soumission, la candidature est transmise au délégueur avec ce score.
- Le détail des bonnes réponses n'est pas montré au candidat, pour ne pas les diffuser.

 US-25 Consulter mes tests
**Profil(s)** : Collaborateur · **Priorité** : S · **Lot** : 2

 En tant que collaborateur, je veux retrouver mes tests passés et ceux qui m'attendent, afin de
 suivre mes candidatures.
**Critères d\'acceptation**

- « Mes tests » liste les quiz passés et les invitations « Nouveau quiz », du plus récent au plus
   ancien.

- Chaque ligne affiche la tâche, l'offre, la date et le score, ou le statut « À passer ».
- Un test « À passer » se lance au clic ; un test déjà passé n'est pas relançable.
- Une invitation dont la tâche a été attribuée à quelqu'un d'autre ou annulée est marquée «
   Expirée ».
- Sans test, la page affiche « Vous n'avez encore passé aucun test ».

## 4.8 Suivi et historique
Les menus « Suivi de tâches » et « Historiques » existent dans la maquette, mais leurs écrans
n'y sont pas dessinés. Leurs user stories sont US-26 à US-28 et US-49 (section 5).

# 5. User stories complémentaires recommandées

La maquette s'arrête à la sélection du collaborateur. Les user stories ci-dessous couvrent
l'exécution, le paiement et l'administration, sans lesquels la promesse « transaction sécurisée »
ne peut pas être tenue. Leurs écrans sont à concevoir.

## 5.1 Exécution et suivi des tâches

 US-26 Suivre mes tâches en cours
**Profil(s)** : Délégueur, Collaborateur · **Priorité** : M · **Lot** : 1

 En tant qu'utilisateur connecté, je veux un tableau de suivi de mes tâches, afin de savoir où en
 est chacune.
**Critères d\'acceptation**

- « Suivi de tâches » liste les tâches attribuées, en cours, livrées ou en litige de l'utilisateur,
   selon son rôle.
- Chaque ligne affiche le titre, l'offre, l'autre partie, le statut, la deadline, le nombre de jours
   restants et le montant.
- Les tâches sont triées par deadline la plus proche.
- Une tâche dont la deadline est dépassée sans livraison est marquée « En retard » en rouge.
- Chaque jour, le système envoie une alerte aux deux parties pour chaque tâche à 2 jours de
   sa deadline, une seule fois par tâche.
- Chaque ligne donne accès aux actions possibles selon le statut et le rôle : payer, livrer,
   valider, demander une révision, ouvrir un litige, envoyer un message.
- Un filtre par statut est disponible.

 US-27 Livrer une tâche
**Profil(s)** : Collaborateur (attributaire de la tâche) · **Priorité** : M · **Lot** : 1

 En tant que collaborateur, je veux déposer mes livrables, afin de faire valider mon travail et
 être payé.
**Critères d\'acceptation**

- Seul le collaborateur attributaire peut livrer, et seulement une tâche « En cours » ; l'API
   répond 403 ou 409 sinon.
- Une livraison contient au moins un fichier ou un lien, et un commentaire facultatif (2 000
   caractères maximum).
- Les fichiers suivent les règles de format et de taille de US-12 ; les liens doivent être des URL
   valides en https.
- Après livraison, la tâche passe à « Livrée », la date est enregistrée et le délégueur est notifié.
- Une livraison effectuée après la deadline est acceptée mais marquée « livrée en retard ».
- Chaque livraison est conservée : en cas de révision, la nouvelle livraison s'ajoute à
   l'historique sans effacer la précédente.

 US-28 Valider une livraison ou demander une révision
**Profil(s)** : Délégueur (propriétaire de la tâche) · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux accepter la livraison ou demander une correction, afin de ne
 payer qu'un travail conforme.
**Critères d\'acceptation**

- Seul le délégueur propriétaire peut valider ou demander une révision, et seulement sur une
   tâche « Livrée ».
- Le délégueur peut télécharger les livrables avant de décider.
- « Valider » demande une confirmation, fait passer la tâche à « Validée » et déclenche la
   libération des fonds (US-31).
- « Demander une révision » exige un motif (20 caractères minimum), fait repasser la tâche «
   En cours » et notifie le collaborateur.
- Une tâche accepte au maximum 2 demandes de révision ; ensuite, seules « Valider » et «
   Ouvrir un litige » restent possibles.
- Sans décision du délégueur sous 7 jours après la livraison, la tâche est validée
   automatiquement (US-31) ; le délégueur est prévenu 2 jours avant.
- Chaque décision est horodatée et visible dans l'historique de la tâche.

## 5.2 Paiement sécurisé (séquestre)

 US-29 Convenir du montant de la tâche
**Profil(s)** : Délégueur, Collaborateur · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux fixer un montant ferme dans la fourchette annoncée, afin que
 les deux parties s'engagent sur un prix clair.
**Critères d\'acceptation**

- Le montant est saisi par le délégueur au moment d'accepter le candidat (US-17).
- Le montant est un entier compris entre le budget minimum et le budget maximum de la tâche,
   bornes incluses.
- Le montant, la commission de la plateforme et le net perçu par le collaborateur sont affichés
   aux deux parties avant engagement.
- Le montant est figé dès que le collaborateur accepte (US-18) et ne peut plus être modifié.
- Tant que le collaborateur n'a pas répondu, le délégueur peut annuler la sélection pour
   corriger le montant.

 US-30 Payer une tâche en séquestre
**Profil(s)** : Délégueur · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux payer la tâche sur un compte séquestre, afin de rassurer le
 collaborateur sans risquer de perdre mon argent.
**Critères d\'acceptation**

- Le bouton « Payer » n'est disponible que pour le délégueur propriétaire, sur une tâche «
   Attribuée » acceptée par le collaborateur.
- Le montant payé est le montant convenu (US-29) ; il ne peut pas être modifié côté
   navigateur.
- Le paiement s'effectue chez l'agrégateur (Mobile Money ou carte) ; TaskD ne stocke aucune
   donnée de carte.

- La tâche ne passe à « En cours » qu'après réception de la confirmation de l'agrégateur,
   jamais sur la seule redirection du navigateur.
- Le paiement est enregistré avec le statut « bloqué en séquestre », la référence de
   l'agrégateur, le montant et la date.
- Une notification de l'agrégateur dont la signature est invalide est rejetée et journalisée.
- Une même notification reçue plusieurs fois n'enregistre le paiement qu'une seule fois.
- En cas d'échec ou d'abandon, la tâche reste « Attribuée » et le délégueur peut réessayer.
- Sans paiement sous 72 heures après l'acceptation du collaborateur, la sélection est annulée
   et les deux parties sont notifiées.
- Les deux parties reçoivent une notification de paiement réussi.

 US-31 Libérer les fonds au collaborateur
**Profil(s)** : Système · **Priorité** : M · **Lot** : 1

 En tant que collaborateur, je veux recevoir mon paiement dès la validation, afin d'être
 rémunéré sans démarche.
**Critères d\'acceptation**

- La libération des fonds est déclenchée par la validation du délégueur, par la validation
   automatique après 7 jours ou par une décision d'arbitrage (US-53).
- Le montant crédité au collaborateur est le montant convenu moins la commission en vigueur
   au moment du paiement (ex. 50 000 XOF avec 10 % de commission donnent 45 000 XOF).
- Les montants sont calculés en entiers (francs CFA), sans nombre à virgule, pour éviter les
   erreurs d'arrondi.
- Le crédit du portefeuille, l'enregistrement de la commission et le changement de statut du
   paiement se font dans une seule transaction : soit tout réussit, soit rien n'est enregistré.
- Les fonds d'une tâche ne peuvent être libérés qu'une seule fois.
- Aucune libération n'a lieu sur une tâche « En litige ».
- Une facture (délégueur) et un reçu (collaborateur) sont générés au format PDF avec un
   numéro unique.
- Les deux parties sont notifiées et invitées à laisser un avis (US-36).

 US-32 Gérer mon portefeuille
**Profil(s)** : Collaborateur · **Priorité** : S · **Lot** : 2

 En tant que collaborateur, je veux consulter mon solde et retirer mes gains, afin de disposer de
 mon argent.
**Critères d\'acceptation**

- Le portefeuille affiche le solde disponible, le montant en attente (tâches en cours) et
   l'historique des crédits et retraits.
- Un retrait nécessite une identité vérifiée (US-39).
- Le montant retiré est un entier, au moins égal au minimum de retrait (proposition : 1 000 XOF)
   et au plus égal au solde disponible.
- Le retrait se fait vers un numéro Mobile Money vérifié au nom de l'utilisateur.
- Le solde est débité à la création du retrait ; en cas d'échec du virement, le montant est
   recrédité et l'utilisateur notifié.

- Deux demandes de retrait simultanées ne peuvent pas rendre le solde négatif.
- Chaque retrait affiche un statut : en cours, effectué ou échoué.

 US-33 Annuler une tâche et être remboursé
**Profil(s)** : Délégueur · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux annuler une tâche avant son démarrage, afin de récupérer mon
 paiement.
**Critères d\'acceptation**

- Une tâche « Publiée » ou « En sélection » peut être annulée par son délégueur après
   confirmation ; tous les candidats sont notifiés.
- Une tâche « Attribuée » non payée peut être annulée ; le collaborateur retenu est notifié.
- Une tâche payée, en cours et sans livraison ne peut être annulée qu'avec l'accord du
   collaborateur ; le délégueur est alors remboursé intégralement.
- Une tâche « Livrée » ne peut pas être annulée ; le délégueur est invité à ouvrir un litige.
- Un motif d'annulation est obligatoire et visible des parties concernées.
- Le remboursement est enregistré comme une transaction distincte, liée au paiement
   d'origine.
- Une offre dont toutes les tâches sont annulées passe au statut « terminée ».

## 5.3 Communication et notifications

 US-34 Échanger par messagerie
**Profil(s)** : Délégueur, Collaborateur · **Priorité** : M · **Lot** : 1

 En tant qu'utilisateur connecté, je veux échanger des messages avec l'autre partie d'une
 tâche, afin de clarifier le travail sans quitter la plateforme.
**Critères d\'acceptation**

- Une conversation existe par couple délégueur–collaborateur et par tâche ; elle s'ouvre dès la
   candidature.
- Seules les deux parties de la conversation (et l'administrateur en cas de litige) peuvent la
   lire ; l'API répond 403 pour tout autre utilisateur.
- Un message contient du texte (2 000 caractères maximum) et/ou des pièces jointes
   soumises aux règles de US-12.
- Les messages s'affichent du plus ancien au plus récent, avec auteur et heure.
- Un message est marqué lu quand le destinataire ouvre la conversation ; le badge de la
   messagerie se met à jour.
- Les nouveaux messages apparaissent sans recharger la page (rafraîchissement automatique
   au moins toutes les 30 secondes).
- Un message envoyé ne peut être ni modifié ni supprimé, pour servir de preuve en cas de
   litige.

 US-35 Recevoir des notifications
**Profil(s)** : Utilisateur connecté · **Priorité** : M · **Lot** : 1

 En tant qu'utilisateur connecté, je veux être prévenu des événements qui me concernent, afin
 de réagir à temps.
**Critères d\'acceptation**

- Une notification est créée pour : nouvelle candidature, sélection, réponse à une sélection,
   paiement, livraison, validation, demande de révision, libération des fonds, nouvel avis,
   nouveau message, alerte de deadline, litige.
- La cloche affiche le nombre de notifications non lues et la liste des 20 plus récentes.
- Un clic sur une notification la marque lue et ouvre l'écran concerné.
- « Tout marquer comme lu » remet le compteur à zéro.
- Les événements clés (sélection, paiement, livraison, validation, litige) déclenchent aussi un
   email.
- L'utilisateur peut désactiver les emails non essentiels dans ses paramètres ; les emails de
   sécurité et de paiement restent toujours envoyés.
- Un utilisateur ne voit que ses propres notifications.

## 5.4 Confiance, avis et litiges

 US-36 Laisser un avis après une tâche
**Profil(s)** : Délégueur, Collaborateur · **Priorité** : M · **Lot** : 1

 En tant qu'utilisateur connecté, je veux noter l'autre partie après une tâche, afin d'aider la
 communauté à choisir ses partenaires.
**Critères d\'acceptation**

- Un avis ne peut être déposé que sur une tâche « Validée », par l'une des deux parties, sur
   l'autre partie.
- Un avis comprend une note entière de 1 à 5 étoiles (obligatoire) et un commentaire de 10 à 1
   000 caractères.
- Chaque partie ne peut déposer qu'un avis par tâche ; la base l'interdit par une contrainte
   d'unicité.
- Un avis publié ne peut plus être modifié par son auteur.
- La note moyenne et le nombre d'avis du destinataire sont recalculés à chaque nouvel avis.
- Quand les deux avis sont déposés, ou 14 jours après la validation, la tâche passe à « Clôturée
   ».
- L'avis affiche le nom, la fonction et la photo de l'auteur, ainsi que la date.
- Le destinataire est notifié du nouvel avis.

 US-37 Ouvrir un litige
**Profil(s)** : Délégueur, Collaborateur · **Priorité** : M · **Lot** : 1

 En tant que partie d'une tâche, je veux ouvrir un litige, afin qu'un tiers tranche un désaccord
 sur le travail ou le paiement.
**Critères d\'acceptation**

- Un litige peut être ouvert par l'une des deux parties sur une tâche « En cours » ou « Livrée ».

- Un motif (choisi dans une liste : travail non conforme, retard, absence de réponse, autre) et
   une description de 50 caractères minimum sont obligatoires ; des preuves peuvent être
   jointes.
- L'ouverture fait passer la tâche à « En litige », gèle les fonds et notifie l'autre partie et les
   administrateurs.
- Une seule procédure de litige peut être ouverte à la fois sur une tâche.
- Pendant le litige, la validation automatique, la livraison et l'annulation sont bloquées.
- L'autre partie peut ajouter sa version et ses preuves.
- Les deux parties voient l'état du litige (ouvert, en examen, tranché) et la décision finale.

 US-38 Signaler un contenu
**Profil(s)** : Utilisateur connecté · **Priorité** : S · **Lot** : 2

 En tant qu'utilisateur connecté, je veux signaler une offre, un profil, un avis ou un message
 abusif, afin de garder la plateforme saine.
**Critères d\'acceptation**

- Une offre, un profil, un avis ou un message peut être signalé depuis un menu « Signaler ».
- Un motif (spam, contenu inapproprié, arnaque, autre) est obligatoire ; un commentaire est
   facultatif.
- Un utilisateur ne peut signaler qu'une fois le même contenu.
- Un utilisateur ne peut pas signaler son propre contenu.
- Le signalement apparaît dans la file de modération (US-52) ; l'auteur du contenu n'est pas
   informé de l'identité du signaleur.
- L'utilisateur reçoit une confirmation de prise en compte.

 US-39 Faire vérifier son identité
**Profil(s)** : Utilisateur connecté · **Priorité** : S · **Lot** : 2

 En tant qu'utilisateur connecté, je veux vérifier mon téléphone et mon identité, afin d'obtenir le
 badge « Vérifié » et de pouvoir retirer mes gains.
**Critères d\'acceptation**

- La vérification du téléphone envoie un code à 6 chiffres par SMS, valable 5 minutes.
- Trois codes erronés invalident le code ; un nouvel envoi est possible après 60 secondes,
   dans la limite de 5 envois par heure.
- La vérification d'identité demande une pièce d'identité (photo recto, et verso si applicable)
   au format jpg, png ou pdf.
- La demande passe au statut « en attente » jusqu'à la décision d'un administrateur, qui peut
   l'approuver ou la rejeter avec un motif.
- Une demande approuvée affiche le badge « Vérifié » sur le profil et autorise les retraits (US-
   32).
- Les pièces d'identité ne sont visibles que par les administrateurs et sont supprimées du
   stockage après décision, seul le résultat étant conservé.

## 5.5 Compte et sécurité

 US-40 Réinitialiser son mot de passe
**Profil(s)** : Visiteur · **Priorité** : M · **Lot** : 1

 En tant qu'utilisateur inscrit, je veux réinitialiser mon mot de passe oublié, afin de retrouver
 l'accès à mon compte.
**Critères d\'acceptation**

- Le lien « Mot de passe oublié » de la page de connexion ouvre un formulaire demandant
   l'email.
- Le même message de confirmation s'affiche que l'email soit inscrit ou non, pour ne pas
   révéler l'existence d'un compte.
- Si l'email est inscrit, un lien de réinitialisation à usage unique, valable 1 heure, est envoyé.
- Le nouveau mot de passe respecte les règles de US-03 et doit être saisi deux fois de
   manière identique.
- Un lien expiré ou déjà utilisé affiche un message et propose de refaire la demande.
- Après réinitialisation, toutes les sessions ouvertes du compte sont déconnectées et un email
   de confirmation est envoyé.
- Les demandes sont limitées à 3 par heure et par email.

 US-41 Gérer son compte et ses données
**Profil(s)** : Utilisateur connecté · **Priorité** : M · **Lot** : 1

 En tant qu'utilisateur connecté, je veux modifier mes informations, mes préférences et pouvoir
 supprimer mon compte, afin de garder la maîtrise de mes données.
**Critères d\'acceptation**

- L'utilisateur peut modifier nom, prénoms, photo, téléphone et profession ; les règles de
   validation de US-03 s'appliquent.
- Un changement d'email exige la confirmation de la nouvelle adresse par un lien avant d'être
   pris en compte.
- Un changement de mot de passe exige l'ancien mot de passe, puis déconnecte les autres
   sessions.
- La photo de profil est au format jpg ou png, 5 Mo maximum, et est recadrée en carré.
- L'utilisateur règle ses préférences de notification par email (US-35).
- L'utilisateur peut télécharger une copie de ses données personnelles (format JSON).
- La suppression du compte est bloquée tant qu'une tâche est en cours, qu'un litige est ouvert
   ou que le solde du portefeuille n'est pas nul ; la raison est affichée.
- Sinon, après saisie du mot de passe, les données personnelles sont anonymisées ; les
   transactions et factures sont conservées pour les obligations comptables, et l'utilisateur est
   déconnecté.

 US-42 Utiliser les deux rôles
**Profil(s)** : Utilisateur connecté · **Priorité** : S · **Lot** : 2

 En tant qu'utilisateur connecté, je veux basculer entre l'espace délégueur et l'espace
 collaborateur, afin d'utiliser un seul compte pour les deux usages.

**Critères d\'acceptation**

- Un utilisateur ayant un seul rôle peut activer l'autre rôle depuis le menu de son avatar.
- L'activation du rôle collaborateur mène à « Complétez votre profil » ; l'activation du rôle
   délégueur est immédiate.
- Un utilisateur à deux rôles bascule de l'un à l'autre en un clic ; le rôle actif est affiché dans
   l'en-tête.
- La barre de navigation, les listes et les actions disponibles correspondent au rôle actif (US-
   06).
- Les données des deux rôles restent rattachées au même compte (avis, portefeuille,
   messagerie).
- Un utilisateur ne peut jamais postuler à ses propres tâches (US-22).

 US-43 Renforcer la connexion
**Profil(s)** : Visiteur, Utilisateur connecté · **Priorité** : C · **Lot** : 3

 En tant qu'utilisateur, je veux me connecter avec Google et activer la double authentification,
 afin de gagner en simplicité et en sécurité.
**Critères d\'acceptation**

- Le bouton « Continuer avec Google » connecte un compte existant ayant le même email, ou
   crée un compte puis demande le rôle et le téléphone.
- Un utilisateur peut activer la double authentification depuis ses paramètres, avec une
   application d'authentification (code à 6 chiffres).
- À l'activation, des codes de secours à usage unique sont fournis une seule fois.
- Quand elle est activée, la connexion demande le code après le mot de passe ; un code faux
   refuse l'accès.
- La désactivation exige le mot de passe et un code valide.

## 5.6 Gestion avancée des offres et des tests

 US-44 Modifier, dupliquer ou clôturer une offre
**Profil(s)** : Délégueur (propriétaire) · **Priorité** : M · **Lot** : 1

 En tant que délégueur, je veux gérer le cycle de vie de mes offres, afin de les tenir à jour.
**Critères d\'acceptation**

- Seul le propriétaire peut modifier, dupliquer ou clôturer une offre.
- Une offre en brouillon, ou une tâche sans candidature, est entièrement modifiable.
- Sur une tâche ayant des candidatures, seules la description et les pièces jointes sont
   modifiables ; les candidats sont notifiés de la modification.
- Le budget, les compétences et le quiz d'une tâche ne sont plus modifiables dès la première
   candidature.
- « Dupliquer » crée une offre en brouillon avec ses tâches, compétences et quiz, mais sans
   candidatures, paiements ni pièces jointes ; la deadline est à ressaisir.
- « Clôturer » une offre retire de la liste publique ses tâches non attribuées et notifie leurs
   candidats ; les tâches déjà attribuées suivent leur cours.
- Une offre sans candidature peut être supprimée ; au-delà, elle ne peut qu'être clôturée.

 US-45 Paramétrer un quiz
**Profil(s)** : Délégueur · **Priorité** : S · **Lot** : 2

 En tant que délégueur, je veux régler la durée et l'ordre des questions et réutiliser mes
 questions, afin de rendre le test fiable sans tout ressaisir.
**Critères d\'acceptation**

- Le délégueur peut fixer la durée totale du quiz, entre 1 et 60 minutes.
- L'option « ordre aléatoire » mélange l'ordre des questions et des options pour chaque
   candidat.
- Toute question créée est enregistrée dans la banque de questions personnelle du délégueur,
   filtrable par compétence.
- Lors de la création d'un quiz, il peut importer des questions de sa banque ; une question
   importée est copiée, sa modification n'affecte pas les quiz déjà passés.
- Les paramètres ne sont plus modifiables dès qu'un candidat a commencé le quiz.
- Les bonnes réponses ne sont jamais envoyées au navigateur d'un candidat.

 US-46 Trouver un postulant
**Profil(s)** : Délégueur · **Priorité** : S · **Lot** : 3

 En tant que délégueur, je veux rechercher des collaborateurs par compétence et recevoir des
 suggestions, afin d'inviter les meilleurs profils sur mes tâches.
**Critères d\'acceptation**

- « Trouver un postulant » permet de rechercher des collaborateurs par compétence, niveau,
   note minimale et mot-clé.
- Les résultats affichent photo, nom, titre, compétences, note, nombre d'avis et tâches
   réalisées, triés par note puis par nombre de tâches.
- Seuls les collaborateurs actifs, au profil complété et non suspendus apparaissent.
- Depuis une tâche publiée, la plateforme suggère les collaborateurs dont les compétences
   recoupent au moins une compétence de la tâche.
- Le délégueur peut inviter un collaborateur à postuler ; celui-ci reçoit une notification avec un
   lien direct.
- Un même collaborateur ne peut être invité qu'une fois par tâche.

 US-47 Publier une offre sur invitation
**Profil(s)** : Délégueur · **Priorité** : S · **Lot** : 3

 En tant que délégueur, je veux réserver une offre aux collaborateurs de ma niche, afin de
 travailler avec des personnes de confiance.
**Critères d\'acceptation**

- À la création ou modification d'une offre, le délégueur choisit la visibilité « publique » (par
   défaut) ou « sur invitation ».
- Une offre sur invitation n'apparaît ni dans la liste ni dans la recherche des collaborateurs non
   invités, et son URL leur renvoie une page 404.
- Le délégueur choisit les invités parmi sa niche de travail (US-19).
- Chaque invité reçoit une notification et un email avec un lien direct.

- La visibilité ne peut plus passer de « publique » à « sur invitation » après la première
   candidature.

 US-48 Enregistrer des favoris
**Profil(s)** : Délégueur, Collaborateur · **Priorité** : C · **Lot** : 3

 En tant que collaborateur, je veux sauvegarder des offres, afin d'y revenir plus tard.
**Critères d\'acceptation**

- Une icône favori sur chaque carte d'offre l'ajoute ou la retire des favoris du collaborateur.
- L'icône d'un favori est pleine ; celle d'une offre non favorite est vide.
- La page « Mes favoris » liste les offres sauvegardées, les plus récentes en premier.
- Un favori dont l'offre est clôturée ou annulée reste visible, marqué « Clôturée », sans bouton
   « Postuler ».
- Le délégueur peut de la même façon marquer des collaborateurs comme favoris depuis leur
   profil.
- Une même offre ou un même collaborateur ne peut figurer qu'une fois dans les favoris.

 US-49 Consulter et exporter l'historique
**Profil(s)** : Délégueur, Collaborateur · **Priorité** : S · **Lot** : 2

 En tant qu'utilisateur connecté, je veux consulter l'historique de mes tâches et paiements, afin
 de suivre mon activité et ma comptabilité.
**Critères d\'acceptation**

- « Historiques » liste les tâches clôturées et annulées de l'utilisateur, ainsi que ses paiements,
   remboursements et retraits.
- Chaque ligne affiche la date, la tâche, l'autre partie, le montant, la commission et le statut.
- La liste est filtrable par période (date de début et de fin) et par type (tâche, paiement, retrait).
- Un total des montants payés (délégueur) ou perçus (collaborateur) est affiché pour la
   période filtrée.
- « Exporter » télécharge la période filtrée au format CSV ou PDF.
- Chaque ligne donne accès à la facture ou au reçu correspondant.
- Un utilisateur ne voit que son propre historique.

## 5.7 Back-office administrateur

 US-50 Gérer les utilisateurs
**Profil(s)** : Administrateur · **Priorité** : M · **Lot** : 1

 En tant qu'administrateur, je veux rechercher, suspendre et réactiver des comptes, afin de
 protéger la plateforme.
**Critères d\'acceptation**

- Seuls les administrateurs accèdent au back-office ; toute route d'administration répond 403
   aux autres utilisateurs.
- L'administrateur recherche un utilisateur par nom, email ou téléphone et filtre par rôle et
   statut.

- La fiche d'un utilisateur affiche ses informations, ses offres, ses tâches, ses transactions et
   ses signalements.
- La suspension exige un motif ; un compte suspendu ne peut plus se connecter, ses offres
   publiques sont masquées et ses sessions ouvertes sont invalidées.
- Un compte peut être réactivé ; l'utilisateur est notifié par email de la suspension et de la
   réactivation.
- Un administrateur ne peut pas suspendre son propre compte.
- Chaque action est inscrite au journal d'audit avec l'auteur, la date, la cible et le motif.

 US-51 Gérer le référentiel des compétences
**Profil(s)** : Administrateur · **Priorité** : M · **Lot** : 1

 En tant qu'administrateur, je veux gérer la liste des compétences et catégories, afin que les
 tags proposés restent cohérents.
**Critères d\'acceptation**

- L'administrateur peut créer, renommer et désactiver des compétences et des catégories.
- Le nom d'une compétence est unique, sans tenir compte des majuscules ni des accents.
- Une compétence appartient à une catégorie (ex. Développement, Design, Marketing, Data).
- Une compétence nouvellement créée est immédiatement proposée dans la création de
   tâche, le CV et les filtres.
- Une compétence utilisée par au moins une tâche ou un CV ne peut pas être supprimée,
   seulement désactivée : elle n'est plus proposée mais reste affichée sur les données
   existantes.
- Le renommage d'une compétence s'applique partout où elle est utilisée.

 US-52 Modérer les contenus signalés
**Profil(s)** : Administrateur · **Priorité** : M · **Lot** : 2

 En tant qu'administrateur, je veux traiter les signalements, afin de retirer les contenus abusifs.
**Critères d\'acceptation**

- La file de modération liste les signalements non traités, les plus anciens en premier, avec le
   contenu, le motif et le nombre de signalements reçus.
- L'administrateur peut masquer le contenu, rejeter le signalement ou suspendre l'auteur (US-
   50).
- Un contenu masqué n'est plus visible publiquement mais reste conservé ; son auteur est
   notifié avec le motif.
- Un signalement rejeté est clos sans effet sur le contenu.
- Tous les signalements d'un même contenu sont traités ensemble.
- Chaque décision est inscrite au journal d'audit.

 US-53 Arbitrer un litige
**Profil(s)** : Administrateur · **Priorité** : M · **Lot** : 1

 En tant qu'administrateur, je veux trancher un litige, afin de débloquer les fonds de manière
 équitable.

**Critères d\'acceptation**

- La liste des litiges affiche les litiges ouverts, les plus anciens en premier, avec la tâche, les
   parties, le montant et le motif.
- Le dossier d'un litige affiche la tâche, les livrables, la messagerie, l'historique des statuts et
   les preuves des deux parties.
- L'administrateur peut passer le litige « en examen » et demander des précisions aux parties.
- La décision « paiement » fait passer la tâche à « Validée » et libère les fonds au collaborateur
   (US-31).
- La décision « remboursement » fait passer la tâche à « Annulée » et rembourse
   intégralement le délégueur.
- Une décision exige une justification écrite, visible des deux parties, qui sont notifiées.
- Une décision rendue est définitive et ne peut pas être exécutée deux fois.
- Chaque décision est inscrite au journal d'audit.

 US-54 Suivre les transactions et commissions
**Profil(s)** : Administrateur · **Priorité** : M · **Lot** : 1

 En tant qu'administrateur, je veux suivre tous les mouvements de fonds et paramétrer la
 commission, afin de garantir l'exactitude financière.
**Critères d\'acceptation**

- La liste des transactions affiche paiements, libérations, commissions, remboursements et
   retraits, avec date, tâche, parties, montant, statut et référence de l'agrégateur.
- Elle est filtrable par période, type et statut, et exportable en CSV.
- Le tableau récapitulatif affiche le total en séquestre, le total des commissions et le total
   remboursé sur la période.
- Le taux de commission est paramétrable (entre 0 et 30 %) ; un nouveau taux s'applique
   uniquement aux tâches payées après sa date d'effet.
- L'historique des taux de commission est conservé.
- La somme des soldes en séquestre correspond toujours à la somme des paiements bloqués
   non libérés ni remboursés ; un écart est signalé en rouge.

 US-55 Consulter le tableau de bord
**Profil(s)** : Administrateur · **Priorité** : S · **Lot** : 3

 En tant qu'administrateur, je veux un tableau de bord d'activité, afin de piloter la croissance.
**Critères d\'acceptation**

- Le tableau de bord affiche, pour une période choisie : nombre d'utilisateurs inscrits et actifs
   par rôle, offres et tâches publiées, taux de tâches menées à terme, volume financier et
   commissions.
- Chaque indicateur est comparé à la période précédente de même durée.
- Les évolutions dans le temps sont représentées par des graphiques.
- Le taux de tâches menées à terme est le nombre de tâches clôturées divisé par le nombre de
   tâches attribuées sur la période.
- Les chiffres affichés sont cohérents avec ceux de la liste des transactions (US-54).

## 5.8 Récapitulatif des user stories
Le cahier des charges compte 55 user stories : 25 issues directement de la maquette (section 4)
et 30 complémentaires (section 5), sans lesquelles la plateforme ne pourrait ni exécuter, ni
payer, ni administrer les tâches. 40 sont indispensables (M), 13 importantes (S) et 2 souhaitables
(C).

 Module                              User         Nombre   Priorité           Lot
                                     stories

 4.1 Accueil et vitrine              US-01, US-   2        1M·1S              Lot 1 : 2
                                     02

 4.2 Authentification et compte      US-03 à      4        4M                 Lot 1 : 4
                                     US-06

 4.3 Profil et CV du collaborateur   US-07 à      3        3M                 Lot 1 : 3
                                     US-09

 4.4 Création d'offre et de tâches   US-10 à      5        4M·1S              Lot 1 : 4 · Lot 2 : 1
                                     US-14

 4.5 Gestion des offres et           US-15 à      5        4M·1S              Lot 1 : 4 · Lot 3 : 1
 sélection                           US-19

 4.6 Recherche d'offres et           US-20 à      3        3M                 Lot 1 : 3
 candidature                         US-22

 4.7 Tests de compétences            US-23 à      3        2M·1S              Lot 2 : 3
                                     US-25

 Sous-total issues de la             US-01 à      25       21 M · 4 S         Lot 1 : 20 · Lot 2 : 4 · Lot 3 : 1
 maquette                            US-25

 5.1 Exécution et suivi des tâches   US-26 à      3        3M                 Lot 1 : 3
                                     US-28

 5.2 Paiement sécurisé               US-29 à      5        4M·1S              Lot 1 : 4 · Lot 2 : 1
 (séquestre)                         US-33

 5.3 Communication et                US-34, US-   2        2M                 Lot 1 : 2
 notifications                       35

 5.4 Confiance, avis et litiges      US-36 à      4        2M·2S              Lot 1 : 2 · Lot 2 : 2
                                     US-39

 5.5 Compte et sécurité              US-40 à      4        2M·1S·1C           Lot 1 : 2 · Lot 2 : 1 · Lot 3 : 1
                                     US-43

 5.6 Gestion avancée des offres      US-44 à      6        1M·4S·1C           Lot 1 : 1 · Lot 2 : 2 · Lot 3 : 3
 et des tests                        US-49

 5.7 Back-office administrateur      US-50 à      6        5M·1S              Lot 1 : 4 · Lot 2 : 1 · Lot 3 : 1
                                     US-55

 Sous-total complémentaires          US-26 à      30       19 M · 9 S · 2 C   Lot 1 : 18 · Lot 2 : 7 · Lot 3 : 5
                                     US-55

 Total                               US-01 à      55       40 M · 13 S · 2    Lot 1 : 38 · Lot 2 : 11 · Lot 3 : 6
                                     US-55                 C

Le lot 1 (MVP) regroupe 38 user stories, soit près de 70 % du périmètre : il est livré en priorité et
recetté à la fin du mois 4 (section 15.2). Les lots 2 et 3, soit 17 user stories, forment la marge
d'ajustement du planning.

# 6. Règles de gestion et cycle de vie

Une tâche passe par huit statuts, de Brouillon à Clôturée ; le paiement est bloqué dès l'attribution
et libéré à la validation.

                          Figure 1 — Cycle de vie d'une tâche : statuts et transitions

Une livraison refusée repart en cours ; une contestation gèle les fonds jusqu'à l'arbitrage de
l'administrateur.
Règles de gestion
 1. Une offre contient au moins une tâche ; une tâche appartient à une seule offre.
 2. Une tâche n'est publiée que si elle a un nom, une description, une deadline future, au moins
    une compétence et une fourchette de budget.
 3. Le budget minimum est strictement inférieur au maximum ; la somme des budgets des
    tâches ne dépasse pas le budget général de l'offre (avertissement sinon).
 4. Pièces jointes : formats jpg, png, pdf, docx, ppt(x) ; taille maximale à fixer (la maquette
    montre des fichiers de 30 Mo).
 5. Un collaborateur ne postule qu'une fois par tâche. Si la tâche a un quiz, la candidature n'est
    enregistrée qu'après le passage du quiz.
 6. Le score du quiz est le pourcentage de bonnes réponses (sur 100). Le seuil de 50 % est
    indicatif : la décision reste au délégueur.
 7. Le délégueur peut envoyer un nouveau quiz à un candidat ; le dernier score fait foi.
 8. Une sélection n'est effective qu'après acceptation par le collaborateur dans un délai à définir
    (ex. 48 h), puis paiement en séquestre par le délégueur.
 9. Le nombre de collaborateurs retenus par tâche est défini par le délégueur (par défaut 1) ; le
    compteur « tâches disponibles » diminue à chaque attribution.
 10.  Un avis ne peut être déposé que sur une tâche clôturée, une seule fois par partie ; la note
    moyenne affichée est la moyenne des avis reçus.

 11. Le statut d'une offre dérive de ses tâches : en attente (aucune attribuée), en cours (au moins
     une attribuée), terminée (toutes clôturées ou annulées).

# 7. Exigences non fonctionnelles

La maquette n'est conçue qu'en desktop 1440 px : le responsive mobile est l'exigence non
fonctionnelle la plus structurante, la majorité des utilisateurs cibles naviguant sur smartphone.

 Domaine         Exigence

 Ergonomie       Responsive mobile, tablette et desktop ; respect de la charte (bleu primaire, vert de
                 progression, police sans-serif) ; parcours de création de tâche réalisable en moins de 5
                 minutes

 Performance     Pages principales affichées en moins de 3 s sur connexion 3G/4G ; images compressées et
                 chargées à la demande ; pagination des listes

 Sécurité        HTTPS, mots de passe hachés (bcrypt/argon2), protection CSRF/XSS/injection, contrôle
                 d'accès par rôle, analyse antivirus des pièces jointes, bonnes réponses des quiz jamais
                 envoyées au navigateur

 Paiement        Aucune donnée de carte stockée ; intégration via un agrégateur certifié ; journal d'audit de
                 chaque mouvement de fonds

 Données         Conformité au Code du numérique du Bénin et aux principes RGPD : consentement, droit
 personnelles    d'accès, de rectification et de suppression ; pages Confidentialité et CGU

 Disponibilité   99,5 % hors maintenance planifiée ; sauvegardes quotidiennes, rétention 30 jours

 Langues et      Français par défaut, anglais en option ; XOF par défaut, autres devises possibles (la maquette
 devises         affiche aussi EUR)

 Accessibilité   Contrastes suffisants, libellés sur tous les champs, navigation clavier (niveau WCAG 2.1 AA
                 visé)

 Maintenabilit   Architecture en microservices REST derrière une passerelle, front séparé, tests automatisés
 é               sur les parcours critiques, documentation de l'API

# 8. Stack technique et architecture

Le backend est découpé en microservices (cinq au départ, section 8.1) Node.js/Express en
TypeScript, qui partagent une base PostgreSQL unique (un schéma par service), derrière une
passerelle API unique ; le front Next.js est une application séparée. Il n'y a pas de monorepo :
chaque application a son propre dépôt GitHub, géré avec pnpm et conteneurisé avec Docker.

 Couche        Outils         Usage attendu
               imposés

 Langage       TypeScript     Front, passerelle et services, mode strict activé. Chaque service publie le
                              contrat OpenAPI de ses routes ; les types utilisés par ses clients (front,
                              passerelle, autres services) sont générés à partir de ce contrat plutôt que copiés
                              à la main

 Gestion de    pnpm           Un dépôt et un lockfile versionné par application : taskd-web, taskd-gateway, un
 paquets                      dépôt par microservice, et taskd-infra pour l'orchestration

 Frontend      Next.js        Rendu serveur pour les pages publiques (accueil, liste d'offres), composants
                              client pour les formulaires et l'assistant de tâche. Le front n'appelle que la
                              passerelle

 Tests front   Vitest         Tests unitaires et d'intégration des composants, hooks et utilitaires

 Documentat    Storybook      Une story par composant développé (boutons, cartes d'offre, carte candidat,
 ion UI                       stepper, uploader, jauge de score…) avec ses états : vide, chargement, erreur,
                              désactivé

 Passerelle    Node.js,       Point d'entrée unique /api/v1 : vérifie le jeton de connexion, transmet l'identité
 API           Express        de l'utilisateur aux services, route chaque requête vers le bon service, limite le
                              débit, sert la documentation Swagger agrégée. Elle ne contient aucune règle
                              métier

 Microservic   Node.js,       Cinq services métier (section 8.1), chacun en couches : routes → contrôleurs →
 es            Express        services métier → dépôts SQL

 Accès aux     pg (node-      Requêtes SQL paramétrées uniquement (aucune concaténation de chaînes), pool
 données       postgres)      de connexions, transactions pour les opérations financières

 Base de       PostgreSQL     Une seule base, conçue par toute la classe (section 8.3) et organisée en un
 données                      schéma PostgreSQL par service. Ses migrations versionnées et ses contraintes
                              d'intégrité sont centralisées dans le dépôt taskd-database

 Conteneurs    Docker         Une image par application. Le dépôt taskd-infra contient le docker compose qui
                              lance front, passerelle, services et la base en local et en CI

## 8.1 Découpage en microservices
Chaque service correspond à un domaine métier cohérent : il possède ses données et toutes les
règles qui s'y appliquent.

 Service       Responsabilité                                      Données possédées              User stories

 identity-     Comptes, authentification, rôles, profils métier,   Utilisateurs, sessions,        US-03 à US-
 service       CV, vérification d'identité, suspension             profils, CV, vérifications     09, US-39 à
                                                                                                  US-43, US-50

 Service       Responsabilité                                       Données possédées               User stories

 offer-        Offres, tâches, compétences, pièces jointes,         Offres, tâches, référentiel     US-10 à US-
 service       candidatures, sélection, quiz, niche, favoris,       des compétences,                25, US-44 à
               recherche de postulants                              candidatures, quiz,             US-48, US-51
                                                                    tentatives

 execution-    Missions (tâches attribuées), suivi, livraisons,     Missions, livraisons, avis,     US-26 à US-
 service       révisions, validation, avis, litiges, signalements   litiges, signalements           28, US-36 à
                                                                                                    US-38, US-52,
                                                                                                    US-53

 payment-      Montant convenu, séquestre, échanges avec            Paiements, transactions,        US-29 à US-
 service       l'agrégateur, libération des fonds,                  portefeuilles, retraits, taux   33, US-49,
               commissions, portefeuille, retraits,                 de commission                   US-54
               remboursements, factures, historique financier

 communicati   Messagerie, notifications, emails et SMS,            Conversations, messages,        US-01, US-02,
 on-service    contenus de la vitrine (témoignages,                 notifications, préférences,     US-34, US-35
               partenaires, pages d'information)                    contenus éditoriaux

 Passerelle    Entrée unique, authentification des requêtes,        Aucune                          US-06
 (taskd-       routage, agrégation des indicateurs du tableau                                       (contrôle
 gateway)      de bord                                                                              d'accès), US-
                                                                                                    55

Frontière entre offres et exécution. Une tâche appartient à offer-service de Brouillon à
Attribuée. Dès que le collaborateur accepte, execution-service crée une mission qui porte les
statuts En cours à Clôturée (cycle de vie de la section 6).
Un découpage de départ, pas un découpage figé. Ces cinq services sont un point de départ.
Les étudiants en charge du développement peuvent en créer d'autres (par exemple séparer le
quiz des offres, ou isoler les litiges), à condition de le justifier par une analyse technique :
- Dossier de décision d'architecture écrit et versionné (une page) : le problème constaté, les
   options envisagées, la décision et ses conséquences.
- Justification fondée sur des critères : domaine métier distinct avec ses propres règles,
   données qu'il serait seul à écrire, besoin de déploiement ou de montée en charge
   indépendant, ou service devenu trop gros pour une mini-équipe. Le seul souhait de « faire
   plus de microservices » n'est pas une justification : chaque service ajoute un dépôt, un
   pipeline, des appels réseau et des contrats à maintenir.
- Impacts identifiés : user stories déplacées, nouveau schéma dans la base commune
   (section 8.3), nouveaux contrats OpenAPI et événements, routes à ajouter dans la passerelle,
   mini-équipe responsable (section 14.2).
- Validation par le lead technique et l'accompagnateur Paterne avant tout développement ; la
   décision est présentée au point de synchronisation hebdomadaire.
- Mise à jour de la documentation : ce tableau, le schéma d'architecture, les diagrammes UML
   et le modèle de données.

## 8.2 Règles d'architecture
- Autonomie. Chaque service a son dépôt, son image Docker, son pipeline CI/CD, son contrat
   OpenAPI et ses tests ; il se déploie sans redéployer les autres. La base de données, elle, est
   commune à tous (section 8.3).
- Propriété des données. Chaque table appartient au schéma d'un seul service. Le service se
   connecte avec un rôle PostgreSQL qui n'a les droits d'écriture que sur son schéma : aucun
   service ne modifie les tables d'un autre.
- Intégrité entre schémas. La base étant unique, les clés étrangères entre schémas sont
   autorisées pour garantir la cohérence des données (ex. le délégueur d'une offre référence
   un utilisateur du schéma identity).
- Lectures entre domaines. Un service lit les données d'un autre domaine par son API interne
   /internal/…, avec un jeton de service et un délai d'expiration, ou par une vue en lecture
   seule explicitement accordée et documentée dans taskd-database.
- Effets de bord par événements. Un changement qui concerne d'autres services est publié
   sous forme d'événement. Le service émetteur l'enregistre dans son schéma, dans la même
   transaction que le changement (table « outbox »), puis l'envoie aux services abonnés sur
   leur route /internal/events, avec nouvelles tentatives et clé d'idempotence. Exemple :
   payment-service publie l'événement payment.escrowed, execution-service passe la
   mission à En cours et communication-service notifie les deux parties.
- Règles dans les services métier. Les règles de gestion (section 6) vivent dans la couche
   service, testables sans HTTP ni base.
- Traçabilité des requêtes. La passerelle attribue un identifiant de corrélation transmis à tous
   les appels et événements, pour suivre une requête d'un service à l'autre dans les journaux.
- Hygiène commune. Validation des entrées sur chaque route, configuration par variables
   d'environnement sans secret dans les dépôts, lint et formatage exécutés en intégration
   continue.
- Langue du code : l'anglais. Tout le code est écrit en anglais : variables, fonctions, classes,
   types, fichiers et dossiers, noms des services et des dépôts, schémas, tables et colonnes de
   la base, routes d'API et champs JSON, noms d'événements, commentaires et intitulés des
   tests. Seuls les textes affichés aux utilisateurs restent en français, rangés dans des fichiers
   de traduction (section 7) et jamais écrits en dur dans le code. Ce cahier des charges et la
   documentation de conception restent rédigés en français.

                Figure 2 — Architecture applicative : microservices et base de données unique

Le front ne parle qu'à la passerelle ; chaque service n'écrit que dans son propre schéma de la
base unique, et les services s'informent mutuellement par événements.
Points à valider. Aucun exécuteur de tests n'est imposé côté backend : proposition de Vitest
avec Supertest dans chaque service, pour un seul outil et un seul format de rapport. Aucun bus
de messages n'est imposé : les événements passent ici par des appels HTTP internes avec table
outbox ; un broker (RabbitMQ, NATS) serait plus robuste et pourra être introduit si l'équipe
l'accepte.

## 8.3 Conception collaborative de la base de données unique
Toute la classe conçoit ensemble une seule base PostgreSQL. Chaque mini-équipe de 2
étudiants propose le modèle de données de son domaine ; les propositions sont revues puis
fusionnées en un modèle unique, utilisé par tous les groupes.
 1. Conventions communes. Avant toute proposition, la classe fixe les conventions : noms en
    anglais et en snake_case, tables au pluriel, clé primaire id de type UUID, clés étrangères
    nommées <entité>_id, colonnes created_at et updated_at sur chaque table, montants en
    entiers (francs CFA), dates avec fuseau horaire, un schéma par domaine (identity, offer,
    execution, payment, communication).
 2. Propositions. Chaque mini-équipe produit le MCD, le MLD et le script de migration de son
    domaine, avec la justification de chaque entité et de chaque association (section 11.2). Elle
    les soumet en pull request dans le dépôt commun taskd-database.
 3. Revue croisée. Chaque proposition est relue par au moins deux autres mini-équipes, dont
    une d'un domaine relié. La revue vérifie : les entités en double (ex. un utilisateur défini dans
    plusieurs propositions), les cardinalités aux frontières entre domaines, le respect des
    conventions, la normalisation et la couverture des user stories.

 4. Fusion. Lors d'un atelier commun, les propositions sont réconciliées en un MCD et un MLD
    uniques : chaque entité n'a qu'un seul schéma propriétaire, les doublons sont supprimés au
    profit de clés étrangères vers l'entité propriétaire, et les écarts de nommage sont
    harmonisés. En cas de désaccord, l'accompagnateur Paterne arbitre.
 5. Validation. Le modèle fusionné est validé, versionné (v1.0) et devient la référence de toute
    la classe ; les migrations initiales en sont tirées.
 6. Évolution. Toute modification ultérieure passe par une pull request sur taskd-database,
    relue par les mini-équipes dont les tables sont concernées, avec des migrations
    rétrocompatibles (section 12.4).

L'intérêt pédagogique est double : chaque mini-équipe apprend à modéliser son domaine, et la
fusion apprend à négocier un modèle commun, à éliminer les redondances et à défendre ses
choix de conception face aux autres.

# 9. Stratégie de tests et assurance qualité

Chaque critère d'acceptation des sections 4 et 5 doit être couvert par au moins un test
automatisé, écrit en Given / When / Then. Tests unitaires et d'intégration sont des livrables
contractuels, accompagnés d'un rapport des tests et d'un rapport de couverture de code
(section 11.4).

## 9.1 Pourquoi des tests unitaires
Un test unitaire vérifie une seule unité de code isolée : une fonction, un service métier, un
composant React. Ses dépendances (base, API, horloge) sont remplacées par des doublures.
- Ils protègent les règles de gestion. Calcul du score du quiz, commission, contrôle du budget
   min/max, transitions de statut : une erreur ici coûte de l'argent ou de la confiance.
- Ils détectent les régressions tôt. Ils s'exécutent en quelques secondes à chaque commit,
   avant que le défaut n'atteigne la recette ou la production, où sa correction coûte beaucoup
   plus cher.
- Ils localisent précisément le défaut. Un test rouge désigne une seule fonction et un seul
   cas.
- Ils rendent le code modifiable. Le prestataire, puis l'équipe qui reprendra le projet, peuvent
   restructurer le code sans craindre de casser une règle.
- Ils documentent le comportement attendu. Écrits en Given / When / Then, ils se lisent
   comme la spécification.

## 9.2 Pourquoi des tests d'intégration
Un test d'intégration vérifie que plusieurs briques fonctionnent ensemble : une route Express
avec son service, sa requête SQL et une vraie base PostgreSQL ; ou un formulaire Next.js avec
ses composants et un appel API simulé.
- Ils trouvent ce que les tests unitaires ne voient pas. Requête SQL erronée, contrainte de
   base violée, transaction mal délimitée, format JSON différent entre front et back.
- Ils vérifient la sécurité d'accès. Un collaborateur ne lit pas les candidats d'une offre qui
   n'est pas la sienne, un non-administrateur n'accède pas au back-office (HTTP 401/403).
- Ils sécurisent les flux d'argent de bout en bout. Paiement en séquestre, notification de
   l'agrégateur reçue deux fois, libération des fonds : seul un test avec la base réelle prouve
   qu'aucun montant n'est perdu ou doublé.
- Ils valident les critères d'acceptation tels que l'utilisateur les vit. Un critère « Given /
   When / Then » d'une user story correspond le plus souvent à un test d'intégration.

## 9.3 Répartition attendue
 Niveau        Ce qui est testé                  Outils           Exemples

 Unitaire      Services métier, validateurs,     Vitest,          Score du quiz (US-24), commission
 back          calculs, machine à états des      doublures pour   (US-31), règle des 2 révisions (US-28)
               tâches                            les dépôts

 Niveau        Ce qui est testé                     Outils            Exemples

 Unitaire      Composants, hooks, fonctions de      Vitest, Testing   Jauge de score colorée (US-16),
 front         formatage et de validation           Library           stepper de l'assistant (US-11), validation
                                                                      du formulaire d'inscription (US-03)

 Intégration   Route Express + service +            Vitest,           Candidature en double refusée (US-22),
 back          PostgreSQL réel (conteneur           Supertest, pg,    accès refusé aux candidats d'autrui
               Docker de test, base réinitialisée   Docker            (US-16), webhook de paiement
               entre les tests)                                       idempotent (US-30)

 Intégration   Pages et parcours assemblant         Vitest, Testing   Assistant de création de tâche complet
 front         plusieurs composants, API            Library,          (US-11 à US-14), parcours de connexion
               simulée                              simulation des    et redirection (US-05, US-06)
                                                    appels réseau

 Documenta     Rendu de chaque composant dans       Storybook         Carte candidat, carte d'offre, uploader
 tion          ses états                                              de fichiers
 composant
 s

Tests de contrat entre services. Chaque service vérifie, dans ses tests d'intégration, que ses
réponses respectent sa spécification OpenAPI. Chaque service consommateur teste ses appels
contre cette même spécification, avec un serveur simulé. Une modification qui casserait un autre
service est ainsi détectée dans le pipeline du service modifié, avant tout déploiement.

## 9.4 Écriture en Given / When / Then
Chaque test respecte trois règles d'écriture, vérifiées en revue de code :
 1. Un intitulé en Given / When / Then, intégralement en anglais, précédé dans le bloc
    describe de l'identifiant de la user story et de son titre traduit en anglais. Il décrit le
    contexte, l'action et le résultat attendu, et c'est lui qui apparaît dans le rapport des tests.
    Aucun mot français n'apparaît dans les intitulés describe et it.
 2. Un corps en trois parties séparées par une ligne vide : d'abord la préparation du contexte
    (Given), puis une seule action (When), enfin la vérification (Then). Aucune autre ligne vide à
    l'intérieur du test, et pas de commentaire nécessaire : la structure se lit d'elle-même.
 3. Une seule assertion par test : un seul expect par test, jamais plusieurs. Un critère qui
    demande plusieurs vérifications donne plusieurs tests, chacun avec son propre intitulé.
    Ainsi, un test en échec désigne exactement la règle non respectée.

Les données de préparation répétées d'un test à l'autre sont créées par des fonctions utilitaires
(ex. buildValidatedTask, seedCollaborator, applyToTask), pour que la partie Given reste
courte et lisible.
Exemple de tests unitaires dans payment-service (US-31, commission) : le critère vérifie deux
montants, il donne donc deux tests.
 import { describe, it, expect } from 'vitest';

 describe('US-31 — Release funds to the collaborator', () => {
    it('Given a 10% commission and a 50,000 XOF task, When the funds are released, Then the
 collaborator receives 45,000 XOF', () => {
      const task = buildValidatedTask({ amount: 50_000, currency: 'XOF' });
      const commissionRate = 0.1;

       const payout = computePayout(task, commissionRate);

       expect(payout.collaboratorAmount).toBe(45_000);
    });

    it('Given a 10% commission and a 50,000 XOF task, When the funds are released, Then the platform
 keeps a 5,000 XOF commission', () => {
       const task = buildValidatedTask({ amount: 50_000, currency: 'XOF' });
       const commissionRate = 0.1;

       const payout = computePayout(task, commissionRate);

       expect(payout.platformFee).toBe(5_000);
    });
 });

Exemple de tests d'intégration dans offer-service (US-22, candidature en double), avec la
base PostgreSQL de test :
 import { describe, it, expect } from 'vitest';

 describe('US-22 — Apply to a task', () => {
    it('Given an application already sent, When the collaborator applies again, Then the request is
 rejected with status 409', async () => {
       const collaborator = await seedCollaborator(db);
       const task = await seedPublishedTask(db);
       await applyToTask(app, task.id, collaborator);

       const response = await applyToTask(app, task.id, collaborator);

       expect(response.status).toBe(409);
    });

    it('Given an application already sent, When the collaborator applies again, Then only one
 application remains stored', async () => {
       const collaborator = await seedCollaborator(db);
       const task = await seedPublishedTask(db);
       await applyToTask(app, task.id, collaborator);

       await applyToTask(app, task.id, collaborator);

       expect(await countApplications(db, task.id)).toBe(1);
    });
 });

Exemple de test front (US-16, jauge de score) :
 import { describe, it, expect } from 'vitest';

 describe('US-16 — Candidate score gauge', () => {
    it('Given a candidate with a score of 45, When their card is displayed, Then the gauge shows the
 low level (red)', () => {
       const candidate = buildCandidate({ quizScore: 45 });

       render(<CandidateCard candidate={candidate} />);

       expect(screen.getByRole('meter', { name: /score/i })).toHaveAttribute('data-level', 'low');
    });
 });

## 9.5 Rapport de couverture de code
Le prestataire livre un rapport de couverture pour le front, la passerelle et chaque microservice à
chaque lot, généré par Vitest (fournisseur v8) aux formats HTML (lecture) et lcov (outils
d'analyse).

 Périmètre                                                           Lignes     Branches    Fonctions

 Front, passerelle et chaque microservice (chacun séparément)        ≥ 80 %     ≥ 75 %      ≥ 80 %

 Modules critiques : auth et permissions, paiements et séquestre,    ≥ 90 %     ≥ 90 %      ≥ 90 %
 transitions de statut, calcul du score

Ces seuils sont une proposition à valider. Ils sont configurés dans Vitest : l'intégration continue
échoue si l'un d'eux n'est pas atteint. Les fichiers générés, la configuration et les stories
Storybook sont exclus du calcul.
La couverture mesure le code exécuté par les tests, pas leur pertinence : un test sans assertion
utile augmente le pourcentage sans rien prouver. Le rapport est donc toujours accompagné de
la matrice de traçabilité ci-dessous.

## 9.6 Traçabilité et définition de « terminé »
Une user story est considérée terminée quand :
 ☐ chaque critère d'acceptation est couvert par au moins un test Given / When / Then nommé
   en anglais avec l'identifiant US, écrit selon les trois règles de la section 9.4 (trois parties
   séparées par une ligne vide, un seul expect par test) ;
 ☐ les tests unitaires et d'intégration passent en intégration continue, dans les conteneurs
   Docker ;
 ☐ les seuils de couverture sont respectés ;
 ☐ chaque nouveau composant d'interface a sa story Storybook ;
 ☐ la matrice de traçabilité (user story → critère → fichier de test) est à jour.

# 10. Incohérences et points à clarifier

Dix points de la maquette sont à trancher avec le porteur du projet avant le développement.

 #            Constat dans la maquette                                         Décision à prendre

 1            La barre de navigation affiche « Trouver un postulant » sur      Fixer un menu distinct par rôle
              l'écran du collaborateur, et « Mes tests » ailleurs

 2            Le détail d'offre affiche « EUR 30000 - 60000 » alors que le     Confirmer la devise unique ou
              reste est en XOF                                                 le multidevise

 3            Sur la fiche offre, le champ « Délégueur de tâche » contient     Afficher le nom du délégueur
              une date

 4            Le champ « Profession » à l'inscription et les « profils » de    Choisir un modèle unique
              l'écran Complétez votre profil font doublon

 5            Les placeholders des champs d'inscription et de connexion        Remplacer par des
              reprennent « Conception de site web »                            placeholders adaptés

 6            Deux budgets (offre et tâche) sans règle de cohérence            Valider la règle 3 de la section
                                                                               6

 7            « Ajouter une offre » et « Ajouter une tâche » coexistent dans   Clarifier le point d'entrée de
              plusieurs menus                                                  création

 8            Aucun écran pour Suivi de tâches, Historiques, Messagerie,       Concevoir ces écrans (section
              Notifications, Mot de passe oublié                               5)

 9            Un même utilisateur peut-il être délégueur et collaborateur ?    Décider : un compte, deux
                                                                               rôles (recommandé)

 10           La notion de « niche de travail » n'est définie nulle part       Définir : équipe de
                                                                               collaborateurs favoris d'un
                                                                               délégueur

Textes à finaliser : plusieurs blocs en « Lorem ipsum », et le copyright « Student, 2022 » du pied
de page.

# 11. Lotissement et livrables

Le lot 1 (MVP) inclut le paiement séquestre et la livraison : sans eux, la plateforme met en relation
sans pouvoir conclure la transaction. Chaque lot n'est accepté que si ses tests passent et que
ses seuils de couverture sont atteints.

 Lot             Objectif                                          User stories

 Lot 1 —         Publier, postuler, sélectionner, exécuter,        US-01 à US-13, US-15 à US-18, US-20 à US-22,
 MVP             payer en séquestre, administrer                   US-26 à US-31, US-33 à US-37, US-40, US-41,
                                                                   US-44, US-50, US-51, US-53, US-54

 Lot 2 —         Quiz de compétences, portefeuille,                US-14, US-23 à US-25, US-32, US-38, US-39,
 Confiance       vérification d'identité, modération, historique   US-42, US-45, US-49, US-52

 Lot 3 —         Niche de travail, recherche de postulants,        US-19, US-43, US-46 à US-48, US-55
 Croissance      offres sur invitation, favoris, connexion
                 renforcée, tableau de bord

Livrables attendus et leur intérêt
Ce cahier des charges a une visée pédagogique : chaque livrable correspond à une bonne
pratique de conception logicielle. Ils sont présentés dans l'ordre où ils interviennent : on
modélise avant de coder, on conçoit les données avant d'écrire les requêtes, et on prouve par
les tests que chaque critère d'acceptation est respecté. Chaque livrable est mis à jour à chaque
lot, pour les user stories de ce lot.

## 11.1 Analyse et conception UML
 Livrable        Contenu attendu                                     Intérêt dans la conception

 Diagramme       Les acteurs (Visiteur, Délégueur,                   Délimite le périmètre du système et répond à
 de cas          Collaborateur, Administrateur, Système,             la question « qui fait quoi ? ». Il se valide avec
 d'utilisation   Agrégateur de paiement) et un cas d'utilisation     le client avant toute ligne de code, vérifie que
                 par user story, regroupés par module, avec les      chaque user story a un acteur et sert de base
                 relations « include » et « extend » (ex. «          aux règles de droits d'accès de l'API.
                 Postuler » inclut « Passer le quiz » quand la
                 tâche en a un). Une courte description
                 textuelle accompagne chaque cas : acteur,
                 préconditions, scénario nominal, scénarios
                 d'erreur.

 Livrable      Contenu attendu                                      Intérêt dans la conception

 Diagrammes    Au minimum 7 flux : inscription et connexion ;       Montre l'ordre des échanges entre les
 de            création d'une tâche (assistant) ; candidature       composants et fait apparaître le contrat de
 séquence      avec quiz ; sélection et acceptation ; paiement      chaque route d'API (données envoyées et
               en séquestre avec notification de                    reçues). Il oblige à décider où vit chaque
               l'agrégateur ; livraison, validation et libération   contrôle (front, service, base) et sert
               des fonds ; ouverture et arbitrage d'un litige.      directement à écrire les tests d'intégration et
               Lignes de vie : acteur, front Next.js,               la documentation Swagger.
               passerelle, microservices concernés (route,
               service, dépôt), leurs bases PostgreSQL,
               services externes ; les échanges entre
               services (appels internes et événements) y
               apparaissent explicitement. Les cas d'erreur
               sont représentés par des fragments « alt ».

 Diagramme     Les classes métier avec leurs attributs typés,       Modélise le domaine avant de coder et fixe un
 de classes    leurs méthodes principales, leurs associations       vocabulaire commun à toute l'équipe. Il est
               avec multiplicités, et les énumérations (statuts     ensuite découpé par microservice (chaque
               de tâche, de candidature, de paiement,               classe appartient à un seul service), se traduit
               niveaux, rôles).                                     en types TypeScript et doit rester cohérent
                                                                    avec le modèle de données MERISE.

 Diagrammes    Au minimum 3 processus : création d'une              Rend visibles les embranchements et les
 d'activité    offre et de ses tâches (assistant en 4 étapes) ;     règles de gestion d'un processus de bout en
               parcours candidature, quiz et sélection ; cycle      bout. Il permet de repérer les cas oubliés (que
               livraison, révision, validation et libération des    se passe-t-il si le délégueur ne répond pas ?)
               fonds. Avec décisions, actions en parallèle          et de dériver la liste des cas de test.
               (ex. notifications) et un couloir par acteur.

## 11.2 Conception des données (MERISE)
 Livrable              Contenu attendu                                   Intérêt dans la conception

 Modèle conceptuel     Les entités, leurs propriétés et identifiants,    Représente les données indépendamment
 de données (MCD,      les associations et leurs cardinalités.           de toute technologie. Il oblige à raisonner
 schéma entité-        Chaque entité et chaque association est           sur les règles du métier (une candidature
 association)          justifiée par écrit : à quoi elle sert, quelles   par tâche, un avis par partie) et évite
                       user stories en ont besoin, pourquoi ces          redondances et incohérences, qui coûtent
                       cardinalités (ex. « une tâche requiert 1 à 8      très cher à corriger une fois la base en
                       compétences, une compétence est                   production. Chaque mini-équipe propose
                       requise par 0 à n tâches » ; la candidature       le modèle de son domaine, puis toute la
                       est une association porteuse de données           classe fusionne les propositions en un
                       entre collaborateur et tâche). Le modèle          MCD unique (section 8.3) ; chaque entité
                       couvre au minimum : utilisateurs et rôles,        est attribuée au schéma du microservice
                       profils métier, CV (expériences,                  qui en est propriétaire.
                       compétences), catégories, offres, tâches,
                       pièces jointes, candidatures, quiz
                       (questions, options, tentatives, réponses),
                       paiements et transactions, portefeuille et
                       retraits, livraisons et révisions, avis,
                       conversations et messages, notifications,
                       litiges, signalements, niche et favoris,
                       journal d'audit.

 Livrable              Contenu attendu                                 Intérêt dans la conception

 Modèle logique de     La traduction du MCD en tables                  Fait le pont entre le modèle conceptuel et
 données (MLD)         relationnelles : clés primaires, clés           la base PostgreSQL unique, organisée en
                       étrangères, tables de jointure issues des       un schéma par service. Il montre comment
                       associations plusieurs-à-plusieurs, en          chaque cardinalité devient une contrainte,
                       citant la règle de passage appliquée à          et prépare le script de création de la base.
                       chaque association. La normalisation
                       (jusqu'à la 3e forme normale) est justifiée,
                       et toute dénormalisation volontaire est
                       expliquée (ex. note moyenne stockée pour
                       la performance).

 Modèle physique :     Les migrations SQL : CREATE TABLE avec          Les règles critiques sont garanties par la
 script de création    types, NOT NULL, UNIQUE, CHECK (ex. budget      base elle-même, même si le code
 PostgreSQL            minimum inférieur au maximum, note entre        applicatif comporte un bug. Les migrations
                       1 et 5), clés étrangères avec                   versionnées permettent de recréer la base
                       comportement à la suppression, index            à l'identique partout (poste, CI, recette).
                       justifiés, et un jeu de données de
                       démonstration.

 Requêtes SQL par      Pour chaque user story, les requêtes            Vérifie que le modèle de données permet
 user story            exécutées par le service concerné               réellement de réaliser chaque user story :
                       (INSERT, SELECT, UPDATE, DELETE), écrites       une requête impossible ou très complexe
                       avec des paramètres ($1, $2…) comme             révèle un modèle à revoir. Les requêtes
                       avec pg, rangées par identifiant US. Les        deviennent ensuite les dépôts SQL du
                       opérations en plusieurs étapes sont             service concerné, et l'usage des
                       encadrées par une transaction (BEGIN /          paramètres protège contre l'injection SQL.
                       COMMIT / ROLLBACK) : acceptation d'un
                       candidat, paiement, libération des fonds,
                       remboursement, retrait. Les requêtes
                       d'agrégat sont fournies pour la note
                       moyenne, l'historique et le tableau de
                       bord.

## 11.3 Développement et documentation technique
 Livrable      Contenu attendu                                     Intérêt dans la conception

 Code          Un dépôt GitHub par application, en                 Un code organisé en couches et versionné se
 source        TypeScript et géré avec pnpm (front Next.js,        relit, se fait relire et évolue sans tout casser.
               passerelle, chacun des cinq microservices,          Les pull requests apprennent à travailler à
               orchestration taskd-infra, base de données          plusieurs sur une même base de code.
               commune taskd-database), chacun avec un
               historique de commits lisible, des branches
               par fonctionnalité et des pull requests relues.

 Environnem    Dockerfile par application ; dans taskd-infra,      Supprime le « ça marche sur ma machine » :
 ent Docker    un fichier docker compose lançant le front, la      tout le monde, CI comprise, exécute le même
               passerelle, les cinq services et la base            environnement.
               PostgreSQL en une commande, avec un
               fichier d'exemple de variables
               d'environnement.

 Livrable        Contenu attendu                                     Intérêt dans la conception

 Documentat      La spécification OpenAPI de chaque                  Sert de contrat entre le front et les services, et
 ion Swagger     microservice, versionnée dans son dépôt, et         entre services : chaque équipe peut avancer
 (OpenAPI)       une vue agrégée de toutes les routes                sans attendre les autres. Elle permet de tester
                 /api/v1 : paramètres, schémas des requêtes          les fonctionnalités de l'API sans interface
                 et réponses, exemples, codes d'erreur et            graphique, et facilite la recette et la prise en
                 authentification. Une interface Swagger UI          main du projet.
                 servie par la passerelle (ex. /api/docs) permet
                 de tester chaque fonctionnalité avec un jeton
                 de connexion ; elle n'est accessible qu'en dev
                 et en staging. La CI vérifie que la spécification
                 est à jour.

 Storybook       Une story par composant d'interface                 Documente les composants réutilisables,
                 développé, avec ses états (normal,                  permet de les développer et de les vérifier
                 chargement, vide, erreur, désactivé), publiée       isolément, et rend la cohérence visuelle
                 en ligne.                                           vérifiable avec la maquette Figma.

 README et       Dans chaque dépôt : présentation de                 Permet à une nouvelle personne de lancer le
 guide           l'application, prérequis, commandes pnpm            projet en quelques minutes ; c'est la première
 d'installatio   (installation, développement, tests,                documentation lue.
 n               couverture, build), organisation des dossiers,
                 conventions de code ; dans taskd-infra, la
                 carte des services et de leurs dépendances.

 Maquettes       Les écrans manquants de la section 5 et les         Concevoir l'interface avant de la développer
 complétées      versions mobiles, dans le fichier Figma.            évite de découvrir les problèmes d'ergonomie
                                                                     une fois le code écrit.

## 11.4 Tests et qualité
 Livrable        Contenu attendu                                     Intérêt dans la conception

 Tests           Les tests du front, de la passerelle et de          Prouvent automatiquement que le code
 unitaires et    chaque service décrits en section 9,                respecte les critères d'acceptation et
 d'intégration   exécutables dans chaque dépôt par une seule         empêchent les régressions (section 9.1 et
                 commande pnpm avec une base PostgreSQL              9.2).
                 de test créée à partir des migrations
                 communes, dans Docker, ainsi que les tests
                 de contrat entre services.

 Rapport des     La liste de tous les tests exécutés, chacun         Rend visible, y compris pour une personne qui
 tests           avec son intitulé rédigé en anglais en Given /      ne lit pas le code, ce qui est vérifié et ce qui
                 When / Then, la user story et le critère            fonctionne. Les intitulés Given / When / Then
                 concernés, le niveau (unitaire ou intégration),     se lisent comme la spécification et relient
                 le statut (réussi, échoué, ignoré) et la durée,     chaque test à une exigence.
                 avec une synthèse des totaux. Il est généré
                 automatiquement par Vitest (formats HTML et
                 JUnit) à chaque exécution de la CI.

 Rapport de      Rapport HTML et lcov du front, de la                Montre les parties du code qu'aucun test
 couverture      passerelle et de chaque microservice,               n'exécute, donc les zones de risque, et
 de code         respectant les seuils de la section 9.5.            empêche la couverture de baisser d'un lot à
                                                                     l'autre.

 Livrable      Contenu attendu                                      Intérêt dans la conception

 Matrice de    Un tableau user story → critère d'acceptation        Garantit qu'aucun critère n'est oublié et
 traçabilité   → test(s) → statut.                                  qu'aucun test n'est inutile ; c'est l'outil de
                                                                    pilotage de la recette.

 Pipeline      Un workflow GitHub Actions dans chaque               Automatise toutes les vérifications : aucun
 CI/CD         dépôt qui, à chaque pull request, installe les       code non testé ou cassant n'entre dans la
 documenté     dépendances avec pnpm, vérifie le lint et les        branche principale, et chaque déploiement est
 sur GitHub    types TypeScript, lance les tests unitaires puis     reproductible. Le documenter apprend à le
               d'intégration (PostgreSQL en service Docker),        maintenir et à le faire évoluer.
               produit les rapports de tests et de couverture,
               échoue si un seuil n'est pas atteint, construit
               l'application et son image Docker, et vérifie
               que la spécification Swagger reste compatible
               avec les contrats des services qui l'utilisent. Il
               exécute aussi les contrôles de sécurité du
               code et, après chaque déploiement, les tests
               d'intrusion prévus pour l'environnement
               concerné (section 13.4). Le dépôt taskd-infra
               lance en plus des tests sur l'ensemble des
               services assemblés avant chaque mise en
               production. Sur la branche principale, chaque
               dépôt déploie automatiquement son
               application sur l'environnement dev ; la
               promotion vers staging puis vers la production
               suit les règles de graduation de la section 12,
               avec approbations configurées dans les
               environnements GitHub. La branche principale
               est protégée : fusion seulement si le pipeline
               est vert et la pull request relue. La
               documentation décrit chaque étape, ses
               déclencheurs, les secrets nécessaires (noms
               seulement) et comment diagnostiquer un
               échec.

 Dossier       Les cas d'abus rattachés aux user stories            Apprend à penser comme un attaquant avant
 security by   sensibles, le modèle de menaces STRIDE avec          d'écrire le code : les failles de conception sont
 design        son schéma des flux et des frontières de             trouvées sur le papier, là où elles coûtent le
               confiance, la classification des données, la         moins cher à corriger, et chaque contre-
               liste de contrôle de revue de code sécurité et       mesure devient une exigence testable.
               la procédure de réponse à incident (section
               13).

 Rapports de   Pour chaque environnement et chaque                  Prouve que la sécurité est vérifiée en continu
 sécurité et   exécution du pipeline : résultats des analyses       et pas seulement déclarée ; il fonde les
 d'intrusion   de code, de dépendances, de secrets et               décisions de graduation et montre l'évolution
               d'images, des scans OWASP ZAP et des 14              du niveau de sécurité d'une version à l'autre.
               scénarios d'intrusion TaskD, avec la sévérité
               de chaque vulnérabilité, son statut de
               correction et le fichier d'exceptions justifiées.

## 11.5 Recette
 Livrable            Contenu attendu                                 Intérêt dans la conception

 Application         L'application accessible en ligne, alimentée    Permet au client de vérifier lui-même les
 déployée en         par le jeu de données de démonstration.         critères d'acceptation dans des conditions
 staging (recette)                                                   proches du réel.

 Cahier de recette   Pour chaque user story du lot, les critères     Formalise l'acceptation du lot par le client
 et procès-verbal    vérifiés manuellement, leur résultat et les     et trace les anomalies à corriger avant le lot
                     anomalies relevées, puis le PV de validation    suivant.
                     signé.

 Stratégie de mise   Le document de la section 12 tenu à jour :      Rend chaque mise en production
 en production et    environnements, responsables, conditions        prévisible, contrôlée et réversible. Il
 règles de           de passage dev → staging → prod,                apprend qu'un logiciel n'est livré qu'une
 graduation          procédure de déploiement, plan de retour        fois déployé sans risque pour les
                     arrière, procédure de correctif urgent, et le   utilisateurs, et que chaque passage
                     journal des mises en production (version,       d'environnement a un responsable
                     date, approbateurs, résultat).                  identifié.

À compléter par le porteur : budget, calendrier, hébergement, choix de l'agrégateur de
paiement, taux de commission, seuils de couverture définitifs.

# 12. Environnements, graduation et mise en production

Toute version passe par trois environnements, toujours dans le même ordre : dev, puis staging,
puis prod. Aucune étape n'est sautée, et c'est la même image Docker, avec le même numéro de
version, qui est promue d'un environnement à l'autre : on ne reconstruit jamais une version pour
la production.

                    Figure 3 — Graduation dev → staging → prod : portes et responsables

Chaque porte a un seul décideur ; un refus à la porte 3 renvoie la version en dev avec ses
motifs.

## 12.1 Les trois environnements
 Environne   Rôle                     Responsa    Données                   Déploiement       Accès
 ment                                 ble

 dev         Intégrer en continu      Lead        Données de                Automatique à     Équipe de
             le travail de l'équipe   technique   démonstration             chaque fusion     développement
             et détecter tôt les                  fictives,                 dans la branche
             problèmes                            réinitialisables à tout   principale d'un
             d'assemblage entre                   moment                    dépôt
             services

 Environne   Rôle                      Responsa   Données              Déploiement        Accès
 ment                                  ble

 staging     Recetter et valider       Accompa    Jeu de données de    Manuel :           Équipe,
             une version dans          gnateur    recette, jamais de   promotion d'une    accompagnateur
             des conditions            Paterne    données réelles ;    version validée    Paterne, client
             identiques à la                      agrégateur de        en dev             pour la recette
             production                           paiement en mode
                                                  test (bac à sable)

 prod        Servir les utilisateurs   David      Données réelles,     Manuel :           David DOSSEH et
             réels                     DOSSEH     sauvegardées         promotion d'une    personnes qu'il
                                                  chaque jour          version validée    désigne ; aucun
                                                                       en staging, dans   accès direct aux
                                                                       une fenêtre de     bases hors
                                                                       déploiement        procédure

Staging est une réplique de prod : même configuration Docker, mêmes versions de Node.js et
PostgreSQL, mêmes variables d'environnement (hors secrets et URL). Chaque environnement a
ses propres secrets, stockés dans les environnements GitHub correspondants. Les données de
prod ne sont jamais copiées vers dev ou staging.

## 12.2 Règles de graduation
Une version ne passe à l'environnement suivant que si toutes les conditions de la porte sont
remplies et que le responsable de l'environnement cible a donné son accord. Ces approbations
sont configurées dans les environnements GitHub (« required reviewers ») : le déploiement reste
bloqué tant que la bonne personne n'a pas approuvé.
Porte 1 — Entrée en dev (décideur : lead technique)
 ☐ La pull request est relue et approuvée par au moins un autre développeur.
 ☐ Le pipeline CI est vert : lint, types TypeScript, tests unitaires, tests d'intégration, tests de
   contrat, seuils de couverture, construction de l'image Docker.
 ☐ La spécification Swagger est à jour et chaque nouveau composant a sa story Storybook.
 ☐ Les migrations de base s'appliquent sans erreur et sont rétrocompatibles avec la version
   précédente du service.
 ☐ Le lead technique peut annuler à tout moment une fusion qui casse dev.
 ☐ Les contrôles de sécurité du code ne signalent aucune vulnérabilité critique ou élevée ni
   aucun secret (section 13.4).

Porte 2 — Graduation dev → staging (demande : lead technique ; décideur : accompagnateur
Paterne)
 ☐ Chaque dépôt concerné porte un numéro de version sémantique (ex. v1.4.0), avec des notes
   de version qui listent les user stories livrées et les migrations incluses.
 ☐ Toutes les user stories du périmètre respectent la définition de « terminé » (section 9.6).
 ☐ La version tourne en dev depuis au moins 24 heures sans anomalie bloquante.
 ☐ Les tests sur l'ensemble des services assemblés (dépôt taskd-infra) sont verts.
 ☐ L'ordre de déploiement entre services est documenté quand une version dépend d'une
   autre.

 ☐ Les rapports de tests et de couverture de la version sont joints à la demande de promotion.
 ☐ Le scan de sécurité et les scénarios d'intrusion exécutés en dev ne remontent aucune alerte
   élevée (section 13.4), et le modèle de menaces est à jour pour les user stories livrées.

Porte 3 — Graduation staging → prod (demande : accompagnateur Paterne ; décideur : David
DOSSEH)
 ☐ Le cahier de recette est exécuté : chaque critère d'acceptation des user stories de la version
   est vérifié en staging, et le procès-verbal de recette est signé.
 ☐ Aucune anomalie bloquante ou majeure n'est ouverte ; les anomalies mineures restantes
   sont listées et acceptées par écrit.
 ☐ Les tests de non-régression des parcours critiques sont réussis en staging : inscription et
   connexion, publication d'une tâche, candidature et quiz, sélection, paiement en séquestre
   (bac à sable), livraison, validation et libération des fonds.
 ☐ Les migrations ont été jouées en staging et leur durée est connue.
 ☐ Le plan de retour arrière est écrit et a été testé en staging.
 ☐ La date et l'heure sont fixées dans une fenêtre de déploiement (section 12.4), et les
   personnes nécessaires sont disponibles.
 ☐ David DOSSEH prononce la décision « go » ou « no-go » ; un « no-go » renvoie la version en
   dev avec ses motifs.
 ☐ Les tests d'intrusion complets en staging sont passés et aucune vulnérabilité critique ou
   élevée n'est ouverte ; le rapport de sécurité est joint à la demande de promotion.

## 12.3 Répartition des responsabilités
 Activité                                        Lead technique   Accompagnateur               David
                                                                  Paterne                      DOSSEH

 Stabilité de dev et fusion des pull requests    Responsable      Informé                      —

 Demande de promotion vers staging               Responsable      Décide                       Informé

 Recette en staging et PV de recette             Contribue        Responsable                  Informé
                                                 (correctifs)

 Demande de promotion vers prod                  Contribue        Responsable                  Décide

 Exécution du déploiement en prod                Exécute          Contrôle les vérifications   Responsabl
                                                                                               e

 Décision de retour arrière en prod              Propose          Consulté                     Décide

 Correctif urgent                                Exécute          Valide en staging            Décide

## 12.4 Stratégie de mise en production
Une mise en production est un déploiement planifié, sans interruption de service, vérifié
immédiatement et réversible en quelques minutes.
Fenêtres de déploiement

- Du mardi au jeudi, en dehors des heures de forte activité (proposition : entre 6 h et 8 h, heure
   de Porto-Novo).
- Jamais le vendredi, le week-end, ni la veille d'un jour férié : l'équipe doit être disponible pour
   réagir dans les heures qui suivent.
- Seuls les correctifs urgents peuvent être déployés hors fenêtre, selon la procédure dédiée
   ci-dessous.

Préparation (veille du déploiement)
 1. L'accompagnateur Paterne transmet la demande de promotion avec le PV de recette, les
    notes de version, l'ordre de déploiement et le plan de retour arrière.
 2. David DOSSEH valide la demande dans l'environnement GitHub « prod ».
 3. Si l'interruption d'une fonctionnalité est possible, les utilisateurs sont prévenus par
    notification.

Déroulement
 1. Sauvegarde complète de la base de production, vérifiée avant de continuer.
 2. Migrations de base « expansives » uniquement : ajout de tables, de colonnes facultatives ou
    d'index, sans supprimer ni renommer ce que la version en cours utilise. Les suppressions
    sont faites dans une version ultérieure, une fois l'ancienne version retirée.
 3. Déploiement service par service, dans l'ordre documenté : d'abord les services qui
    fournissent une donnée ou un événement, puis ceux qui les consomment, puis la passerelle,
    et le front en dernier.
 4. Pour chaque service, remplacement progressif des conteneurs : la nouvelle version ne reçoit
    du trafic qu'une fois sa route de santé (/health) au vert, et l'ancienne n'est arrêtée
    qu'ensuite.
 5. Un service ne démarre pas tant que le précédent n'est pas déployé et vérifié.

Vérifications après déploiement
- Dans les 15 minutes : tests automatiques de fumée en production (routes de santé de tous
   les services, connexion d'un compte de test, affichage de la liste des offres, ouverture du
   détail d'une offre). Aucun vrai paiement n'est déclenché.
- Pendant 1 heure : surveillance du taux d'erreurs, des temps de réponse et des journaux de
   chaque service, ainsi que de la cohérence des soldes en séquestre (US-54).
- À l'issue, David DOSSEH déclare la mise en production terminée ou déclenche un retour
   arrière.

Retour arrière
- Déclencheurs : un parcours critique en échec, un taux d'erreurs nettement supérieur à celui
   d'avant le déploiement, ou tout écart dans les montants en séquestre.
- Décision : David DOSSEH, sur proposition du lead technique.
- Exécution : redéploiement des images de la version précédente, toujours conservées dans le
   registre. Les migrations étant rétrocompatibles, l'ancienne version fonctionne sur la base
   migrée sans restauration. La restauration de la sauvegarde n'est utilisée qu'en dernier
   recours, sur décision explicite de David DOSSEH.
- Objectif : retour à la version précédente en moins de 15 minutes après la décision.

Correctif urgent (hotfix)
- Réservé aux anomalies bloquantes en production, ou aux failles de sécurité et erreurs
   financières.
- La branche de correctif part de la version en production, jamais de la branche principale,
   pour ne pas embarquer de fonctionnalités non recettées.
- Le pipeline CI complet s'applique ; la recette en staging est réduite aux tests de non-
   régression des parcours critiques et au scénario de l'anomalie, validés par l'accompagnateur
   Paterne.
- David DOSSEH autorise le déploiement, possible hors fenêtre.
- Le correctif est ensuite reporté dans la branche principale pour ne pas réapparaître à la
   version suivante.

Traçabilité et retour d'expérience
- Chaque déploiement, dans chaque environnement, est inscrit au journal des mises en
   production : version, date et heure, demandeur, approbateurs, résultat des vérifications,
   retour arrière éventuel. GitHub conserve automatiquement l'historique des déploiements par
   environnement.
- Tout retour arrière ou incident en production donne lieu, sous 5 jours ouvrés, à une analyse
   écrite sans recherche de coupable : chronologie, cause, impact, actions pour éviter qu'il se
   reproduise.

# 13. Sécurité dès la conception (security by design)

Les étudiants adoptent une approche « security by design » : la sécurité est une exigence traitée
dès l'expression du besoin et à chaque étape du projet, au même titre que les fonctionnalités, et
non une vérification ajoutée à la fin. TaskD manipule des données personnelles, des pièces
d'identité et de l'argent : une faille coûte la confiance des utilisateurs et peut avoir des
conséquences financières et légales.
Pourquoi dès la conception ? Une faille de conception (un contrôle d'accès oublié, un montant
calculé côté navigateur) ne se corrige pas par un simple correctif : elle oblige à revoir
l'architecture, les données et les tests. La même faille, identifiée sur un diagramme, se corrige
en quelques minutes. Plus un défaut de sécurité est détecté tard, plus il coûte cher.

## 13.1 Principes à appliquer
 Principe        Ce qu'il signifie                         Application dans TaskD

 Moindre         Chaque utilisateur, service ou compte     Un service n'écrit que dans son schéma de la base ;
 privilège       technique n'a que les droits              le compte de base d'un service ne peut pas modifier
                 strictement nécessaires                   le schéma en fonctionnement ; seuls les
                                                           administrateurs voient les pièces d'identité

 Défense en      Plusieurs barrières indépendantes,        Le rôle est vérifié par la passerelle et la propriété de
 profondeur      pour qu'une seule défaillance ne          chaque objet par le service ; les règles critiques
                 suffise pas                               sont aussi des contraintes en base

 Ne jamais       Toute donnée venant du navigateur,        Schéma de validation sur chaque route ; montant
 faire           d'un autre service ou d'un partenaire     d'un paiement lu en base, jamais dans la requête ;
 confiance aux   est validée                               notifications de l'agrégateur vérifiées par signature
 entrées

 Sécurité par    La configuration par défaut est la plus   Toute route exige une authentification sauf
 défaut          sûre                                      exception déclarée ; offres en brouillon invisibles ;
                                                           cookies sécurisés dès le développement

 Échec           En cas d'erreur, le système refuse        Un service d'identité indisponible entraîne un refus
 sécurisé        plutôt qu'il n'autorise                   d'accès, pas un accès libre ; aucune trace
                                                           technique dans les messages d'erreur

 Minimisation    Ne collecter et ne conserver que le       Pièces d'identité supprimées après vérification ;
 des données     nécessaire                                email et téléphone masqués par défaut ; aucune
                                                           donnée personnelle dans les journaux

 Réduction de    Exposer le moins de points d'entrée       Seuls le front et la passerelle sont accessibles
 la surface      possible                                  depuis Internet ; routes /internal/… jamais
 d'attaque                                                 exposées

 Traçabilité     Toute action sensible laisse une trace    Journal d'audit des actions d'administration, des
                 exploitable                               paiements et des décisions de litige, avec identifiant
                                                           de corrélation

 Ne pas          Utiliser des bibliothèques reconnues      Hachage des mots de passe avec argon2 ou bcrypt,
 réinventer la   et maintenues                             jetons signés avec une bibliothèque standard, TLS
 cryptographie                                             partout

## 13.2 La sécurité à chaque étape du projet
 Étape           Pratique attendue                                                       Livrable

 Expression      Pour chaque user story sensible (connexion, paiement, fichiers,         Cas d'abus rattachés aux
 du besoin       litiges, administration), rédiger aussi des « cas d'abus » : ce qu'un   user stories
                 utilisateur malveillant tenterait, et le comportement attendu. Ils
                 deviennent des critères d'acceptation de sécurité.

 Conception      Modéliser les menaces avec la méthode STRIDE (usurpation                Modèle de menaces
                 d'identité, falsification, répudiation, fuite d'information, déni de
                 service, élévation de privilèges) sur un schéma des flux de
                 données montrant les frontières de confiance : navigateur,
                 passerelle, services, bases, agrégateur, fournisseur d'email et de
                 SMS. Chaque menace est notée (probabilité, impact) et reçoit une
                 contre-mesure.

 Données         Classer chaque donnée du MCD : publique, interne, personnelle,          Classification des
                 sensible (pièces d'identité, numéros Mobile Money, données              données dans le dossier
                 financières). Le niveau détermine le chiffrement, les droits            MERISE
                 d'accès, la durée de conservation et l'interdiction d'apparaître
                 dans les journaux.

 Développem      Appliquer les règles de la section 13.3, en s'appuyant sur le           Liste de contrôle de
 ent             référentiel OWASP (Top 10 et ASVS niveau 2). Chaque pull request        revue de code
                 est relue avec une liste de contrôle sécurité.

 Tests           Tester les cas d'abus comme des critères d'acceptation, et              Rapports de sécurité du
                 automatiser les analyses de sécurité et les tests d'intrusion dans le   pipeline
                 pipeline (section 13.4).

 Déploiement     Durcir les conteneurs et la configuration, surveiller les journaux,     Procédure de réponse à
 et              appliquer les mises à jour de sécurité, disposer d'une procédure        incident
 exploitation    de réponse à incident (qui prévenir, comment isoler, comment
                 informer les utilisateurs).

Chaque groupe désigne parmi ses membres un référent sécurité. Il tient à jour le modèle de
menaces, suit les vulnérabilités remontées par le pipeline et valide les exceptions (fausses
alertes) avec le lead technique.

## 13.3 Mesures de sécurité imposées
Ces mesures sont des exigences : chacune doit être vérifiable par un test automatisé ou par un
contrôle du pipeline.

 Domaine                Mesures attendues

 Authentification et    Mots de passe hachés avec argon2 ou bcrypt ; jeton de session dans un cookie
 sessions               HttpOnly, Secure, SameSite=Lax ; expiration et invalidation côté serveur à la
                        déconnexion, au changement de mot de passe et à la suspension ; blocage après 5
                        échecs ; double authentification obligatoire pour les administrateurs

 Autorisation           Chaque route déclare le ou les rôles autorisés ; chaque service vérifie en plus que
                        l'objet demandé appartient à l'utilisateur (offre, candidature, mission, conversation),
                        pour empêcher l'accès aux données d'autrui en changeant un identifiant dans l'URL ;
                        les identifiants publics sont des UUID, pas des nombres qui se suivent ; un utilisateur ne
                        peut jamais modifier son rôle ou des champs protégés en les ajoutant à une requête

 Domaine               Mesures attendues

 Entrées et sorties    Validation de chaque requête par un schéma (types, longueurs, formats) ; requêtes SQL
                       toujours paramétrées ; aucun HTML fourni par l'utilisateur rendu tel quel dans le front
                       (pas de dangerouslySetInnerHTML) ; messages d'erreur génériques sans trace
                       technique

 En-têtes et           HTTPS obligatoire avec HSTS ; politique de sécurité du contenu (CSP) stricte ; X-
 navigateur            Content-Type-Options, interdiction d'affichage dans un cadre externe, en-tête Server
                       masqué (par exemple avec Helmet côté Express) ; CORS limité au domaine du front

 Limitation des abus   Limite de débit par adresse et par compte à la passerelle, plus stricte sur connexion,
                       inscription, mot de passe oublié, OTP et candidature ; réponse 429 au-delà

 Fichiers              Vérification du type réel et de la taille côté serveur ; nom de fichier régénéré à
                       l'enregistrement ; analyse antivirus avant mise à disposition ; stockage privé,
                       téléchargement par lien signé à durée limitée

 Communication         Seuls le front et la passerelle sont exposés ; services et bases sur un réseau Docker
 entre services        interne ; appels internes authentifiés par un jeton de service propre à chaque service ;
                       événements vérifiés et idempotents

 Paiement              Montant toujours lu en base ; notifications de l'agrégateur vérifiées par signature et
                       traitées une seule fois ; aucune donnée de carte stockée ; chaque mouvement de fonds
                       journalisé et rapprochable

 Secrets               Aucun secret dans le code, les images Docker ou l'historique Git ; secrets stockés par
                       environnement dans GitHub ; secrets différents pour dev, staging et prod ; rotation
                       après tout départ d'un membre ou toute fuite suspectée

 Données               Chiffrement en transit partout et au repos pour les données sensibles ; aucune donnée
 personnelles          personnelle, mot de passe, jeton ou numéro de paiement dans les journaux ; durées de
                       conservation définies ; anonymisation à la suppression d'un compte

 Dépendances           Lockfile pnpm versionné ; alertes et mises à jour automatiques de sécurité
                       (Dependabot) ; aucune dépendance avec une vulnérabilité critique ou élevée connue en
                       production

 Conteneurs            Images de base minimales et à jour ; processus exécuté avec un utilisateur non
                       administrateur ; aucun outil de développement dans l'image de production ; images
                       analysées avant déploiement

 Journalisation et     Journal d'audit inaltérable des actions sensibles ; alertes sur les pics d'échecs de
 surveillance          connexion, de réponses 403 et d'erreurs de paiement ; Swagger UI et Storybook non
                       exposés publiquement en production

## 13.4 Tests de sécurité et d'intrusion dans le pipeline CI/CD
Le pipeline vérifie la sécurité à deux moments : sur le code, avant toute fusion, puis sur
l'application déployée, après chaque déploiement dans chaque environnement. L'intensité des
tests d'intrusion augmente de dev à staging, et devient non intrusive en production pour ne
jamais mettre en danger les données réelles.

 Moment        Contrôles exécutés automatiquement                 Bloquant si

 Chaque pull   Analyse statique du code à la recherche de         Une vulnérabilité critique ou élevée, ou un
 request       failles (CodeQL ou Semgrep) ; analyse des          secret détecté
 (avant dev)   dépendances (pnpm audit, Dependabot) ;
               détection de secrets dans le code et
               l'historique (gitleaks) ; analyse de l'image
               Docker (Trivy) ; tests d'autorisation des
               services (réponses 401 et 403)

 Après         Scan de vulnérabilités rapide et passif du front   Une alerte de niveau élevé, ou un scénario
 déploiement   et de l'API (OWASP ZAP en mode « baseline »,       d'intrusion qui réussit
 en dev        et en mode API à partir de la spécification
               OpenAPI) ; contrôle des en-têtes de sécurité et
               de la configuration HTTPS ; exécution des
               scénarios d'intrusion TaskD ci-dessous avec
               des comptes de test

 Après         Tests d'intrusion automatisés complets : scan      Une vulnérabilité critique ou élevée ouverte :
 déploiement   actif OWASP ZAP authentifié, avec un compte        la porte 3 vers prod reste fermée
 en staging    par rôle (délégueur, collaborateur,
               administrateur), guidé par la spécification
               OpenAPI de chaque service ; analyse de la
               configuration TLS ; recherche de vulnérabilités
               connues (Nuclei) ; tous les scénarios
               d'intrusion TaskD ; vérification qu'aucun
               service interne n'est joignable depuis Internet

 Après         Contrôles non intrusifs uniquement : scan          Toute régression : alerte immédiate à David
 déploiement   passif OWASP ZAP « baseline », en-têtes de         DOSSEH et au lead technique, retour arrière
 en prod       sécurité, certificat TLS (validité et date         si une faille est exploitable
               d'expiration), ports exposés, absence de
               Swagger UI, Storybook et routes internes
               accessibles publiquement. Les mêmes
               contrôles sont aussi relancés chaque semaine
               par un déclenchement planifié

Aucun scan actif n'est lancé en production sans l'autorisation écrite de David DOSSEH : un scan
actif envoie des milliers de requêtes qui pourraient créer ou modifier des données réelles.
Scénarios d'intrusion propres à TaskD
Ces scénarios sont écrits comme des tests automatisés exécutés contre l'application déployée,
en respectant les règles d'écriture de la section 9.4 (intitulé Given / When / Then en anglais, trois
parties, un seul expect). Chacun doit échouer côté attaquant : le test réussit quand l'attaque est
bloquée.
 1. Accès aux données d'autrui : un collaborateur demande les candidatures d'une offre qui ne
    lui appartient pas, ou la mission d'un autre collaborateur, en changeant l'identifiant dans
    l'URL ; la réponse est 403 ou 404.
 2. Élévation de privilèges : un utilisateur non administrateur appelle une route du back-office ;
    un utilisateur ajoute "role": "admin" à la mise à jour de son profil ; l'accès est refusé et le
    rôle reste inchangé.
 3. Routes internes : un appel depuis Internet à une route /internal/… ou directement au port
    d'un service ne reçoit aucune réponse utile.

 4. Injection SQL : des chaînes d'injection envoyées dans la recherche, les filtres et les
    formulaires ne provoquent ni erreur 500, ni fuite de données, ni résultat inattendu.
 5. Script malveillant stocké : une description d'offre, un message ou un avis contenant du
    code JavaScript est affiché comme du texte et n'est jamais exécuté.
 6. Force brute : 6 tentatives de connexion erronées déclenchent le blocage du compte ; un
    débit excessif sur les routes sensibles reçoit une réponse 429.
 7. Jeton falsifié : un jeton expiré, à la signature modifiée ou sans signature est refusé (401) ; un
    jeton utilisé après déconnexion ou suspension du compte est refusé.
 8. Notification de paiement forgée : une notification d'agrégateur à la signature invalide est
    rejetée sans changer aucun statut ; une notification valide rejouée n'enregistre pas un
    second paiement.
 9. Montant manipulé : un montant modifié dans une requête de paiement ou de retrait est
    ignoré ; c'est toujours le montant enregistré qui s'applique, et un retrait supérieur au solde
    est refusé.
 10.   Fichier piégé : un exécutable renommé en .pdf, un fichier trop lourd ou un nom de fichier
    contenant ../ sont refusés.
 11. Triche au quiz : aucune réponse de l'API ne contient la bonne réponse d'une question ; une
     réponse envoyée après l'expiration du minuteur est refusée.
 12.Énumération de comptes : connexion, inscription et mot de passe oublié ne permettent pas
    de savoir si un email est inscrit (mêmes messages, temps de réponse comparables).
 13.Requête depuis un site tiers : une requête qui modifie des données, envoyée depuis une
    autre origine avec les cookies de l'utilisateur, est refusée.
 14.   Fuite d'informations techniques : aucune réponse d'erreur ne contient de trace
    d'exécution, de requête SQL ou de version de logiciel.

Traitement des vulnérabilités trouvées

 Sévérité      Délai de correction                                           Effet sur la graduation

 Critique      Immédiat ; correctif urgent si la version est en production   Bloque toute promotion

 Élevée        Avant la promotion suivante                                   Bloque la promotion

 Moyenne       Avant le lot suivant                                          Ne bloque pas, inscrite au
                                                                             backlog

 Faible        Planifiée selon la priorité                                   Ne bloque pas

Une alerte jugée fausse est inscrite dans un fichier d'exceptions versionné, avec sa justification
et une date de réexamen, validée par le référent sécurité et le lead technique. Chaque exécution
produit un rapport de sécurité par environnement, conservé comme artefact du pipeline GitHub.

# 14. Organisation des équipes étudiantes

Tout groupe d'étudiants qui réalise ce projet s'organise en mini-équipes de 2 membres au
maximum : un développeur front et un développeur back. Il n'y a pas de rôle dédié au test, au
déploiement ou au DevOps : ces tâches sont partagées entre les deux membres de chaque mini-
équipe.

## 14.1 Composition d'une mini-équipe
 Rôle          Responsabilités principales

 Développeu    Écrans Next.js du domaine de l'équipe, composants et leurs stories Storybook, tests unitaires et
 r front       d'intégration front, appels à la passerelle selon les contrats OpenAPI

 Développeu    Microservice Express du domaine, tables du schéma du domaine dans la base commune et
 r back        propositions de migrations, requêtes SQL, spécification OpenAPI et Swagger, tests unitaires,
               d'intégration et de contrat back

Tâches partagées entre les deux membres

 Tâche             Organisation attendue

 Conception        Diagrammes UML et modèle MERISE du domaine réalisés ensemble, pour que le front et le
                   back partagent la même vision du domaine

 Tests             Chacun écrit les tests de son code ; les tests de bout en bout du domaine et les scénarios
                   d'intrusion (section 13.4) sont écrits à deux

 CI/CD et          Workflows GitHub Actions, fichiers Docker et configuration des environnements des dépôts
 DevOps            de l'équipe, maintenus à deux

 Déploiement       Promotions et mises en production du domaine selon les règles de la section 12, préparées
                   à deux

 Sécurité          Cas d'abus et modèle de menaces du domaine, correction des vulnérabilités remontées par
                   le pipeline

 Documentation     README, notes de version, cahier de recette du domaine
 et recette

Pour chaque tâche partagée, un responsable principal est nommé pour la durée d'un lot, et les
responsabilités s'inversent au lot suivant : les deux membres pratiquent ainsi le test, le
déploiement et le DevOps au cours du projet.

## 14.2 Répartition du travail entre mini-équipes
Chaque mini-équipe prend en charge un domaine de bout en bout : son microservice et les
écrans du front qui l'utilisent. Un microservice ajouté après validation (section 8.1) est attribué à
une mini-équipe au même titre que les autres. Ce découpage suit les microservices de la section

## 8.1 et limite les dépendances entre équipes.

 Domaine       Microservice    Écrans du front

 Identité      identity-       Inscription, connexion, mot de passe oublié, profil et CV, paramètres, gestion
               service         des utilisateurs (admin)

 Domaine       Microservice    Écrans du front

 Offres        offer-          Création d'offre et assistant de tâche, mes offres, liste et détail des offres,
               service         candidats, quiz, compétences (admin)

 Exécution     execution-      Suivi de tâches, livraison et validation, avis, litiges, modération (admin)
               service

 Paiement      payment-        Paiement en séquestre, portefeuille et retraits, historiques, transactions (admin)
               service

 Communica     communicatio    Messagerie, notifications, page d'accueil et pages d'information
 tion          n-service

La passerelle et le dépôt d'orchestration taskd-infra sont confiés à une mini-équipe désignée,
de préférence celle du domaine Communication, le plus léger. Si le groupe compte moins de
mini-équipes que de domaines, une mini-équipe prend plusieurs domaines ; s'il en compte plus,
un domaine lourd (Offres) peut être partagé entre deux mini-équipes, l'une sur les offres et
tâches, l'autre sur les candidatures et le quiz.

## 14.3 Coordination du groupe
- Le lead technique (responsable de dev, section 12) et le référent sécurité (section 13.2) sont
   désignés parmi les membres du groupe ; ils gardent leur rôle de développeur dans leur mini-
   équipe.
- Les contrats OpenAPI entre services sont discutés et validés par les mini-équipes
   concernées avant le début du développement d'une user story qui les relie.
- Les développeurs front de toutes les mini-équipes partagent le dépôt taskd-web : ils
   s'accordent sur l'organisation des dossiers, les composants communs et les conventions de
   nommage dès le premier lot.
- Une pull request est relue par l'autre membre de la mini-équipe ou par un développeur de
   même spécialité d'une autre mini-équipe.
- Un point de synchronisation court réunit chaque semaine un membre de chaque mini-
   équipe : avancement, dépendances, changements de contrat, vulnérabilités ouvertes.
- La base de données est unique pour toute la classe : chaque mini-équipe propose le modèle
   de son domaine, puis les propositions sont revues et fusionnées selon le processus de la
   section 8.3.

# 15. Déroulement du projet, suivi et évaluation

Le projet dure 6 mois (26 semaines) et suit quatre phases, et chacune se termine par un livrable
évalué : c'est en produisant ces livrables, dans l'ordre, que s'apprend la conception. Une phase
n'est close que lorsque son livrable est validé par l'accompagnateur Paterne. Le cadrage et la
conception initiale tiennent dans le sprint 0 ; la conception se poursuit ensuite sprint après
sprint, et aucune user story n'entre en réalisation tant que sa conception n'est pas validée.

## 15.1 Phases et livrables
 Phase             Objectif                Livrables attendus                            Ce que la phase apprend

 1. Cadrage        Comprendre et           Expression des besoins, cahier des            Passer d'une demande
 (semaine 1)       formaliser le besoin    charges complété par l'équipe, user           floue à des exigences
                                           stories avec leurs critères d'acceptation     précises et vérifiables
                                           (sections 4 et 5), points à clarifier
                                           tranchés (section 10)

 2. Conception     Décider comment le      Diagrammes de cas d'utilisation, de           Anticiper, comparer des
 (semaine 2,       système sera            classes et de séquence, MCD et MLD            options et justifier ses
 puis à chaque     construit avant         (proposition pour la base commune,            choix par écrit
 sprint)           d'écrire du code        section 8.3), architecture (section 8),
                                           maquettes complétées (section 11)

 3. Réalisation    Construire le produit   Des sprints de 2 semaines : à chaque          Livrer souvent, par petits
 (semaines 3 à     par incréments          sprint, le code, les tests, les rapports de   morceaux testés, et
 24, 11 sprints)                           tests et de couverture, la démo et la         corriger le tir à chaque
                                           rétrospective écrite                          sprint

 4. Recette et     Prouver que le          Rapports de tests, de couverture et de        Démontrer et défendre
 démo finale       produit répond au       sécurité, documentation (Swagger,             son travail devant un
 (semaines 25      besoin                  Storybook, README, pipeline CI/CD),           client
 et 26)                                    cahier de recette et procès-verbal,
                                           soutenance

Déroulement d'un sprint de 2 semaines
 1. Planification : l'équipe choisit dans le backlog les user stories du sprint, en suivant l'ordre
    des lots (section 11), et découpe chacune en tickets estimés ; l'encadrant valide ce backlog
    de sprint avant le démarrage (section 15.2).
 2. Développement : chaque ticket suit le circuit pull request, revue de code et pipeline CI
    (section 12.2).
 3. Démo : l'équipe montre ce qui fonctionne réellement en fin de sprint.
 4. Rétrospective : l'équipe fait le point sur sa façon de travailler et fixe une action
    d'amélioration pour le sprint suivant.

## 15.2 Planning de réalisation sur 6 mois (Scrum)
Le projet dure 6 mois, soit 26 semaines, et suit l'approche agile Scrum : un sprint 0 de 2
semaines pour le cadrage et la conception initiale, 11 sprints de réalisation de 2 semaines, puis 2
semaines de recette finale. Les premières fonctionnalités sont testables dès la fin du mois 1. Ces

6 mois couvrent uniquement la version web : la version mobile sera réalisée après la livraison de
la version web.
Rôles Scrum

 Acteur                    Rôle Scrum              Responsabilités

 Encadrant                 Product Owner et        Porte la vision du produit, ordonne le backlog selon les lots
                           superviseur du micro-   (section 11), valide l'objectif et le backlog de chaque sprint,
                           planning                accepte ou refuse les user stories en démo

 Accompagnateur            Scrum Master            Anime le point hebdomadaire, aide à lever les blocages, reçoit
 Paterne                                           les rétrospectives, décide des promotions en staging (section
                                                   12)

 Mini-équipes (un          Équipe de               Découpent et estiment les tickets, développent, testent et
 dev front, un dev         développement           déploient les user stories auxquelles elles se sont engagées
 back)

Micro-planning supervisé par l'encadrant
- Avant chaque sprint, chaque mini-équipe propose son backlog de sprint : les user stories
   retenues, leur découpage en tickets et une estimation en points. L'encadrant le valide, avec
   l'objectif du sprint écrit en une phrase.
- Une user story n'entre dans un sprint que si sa conception est validée : diagrammes, modèle
   de données et contrat d'API à jour.
- Le backlog de sprint est tenu dans un tableau GitHub Projects partagé (À faire, En cours, En
   revue, Terminé), qui est la seule source de l'avancement.
- Une user story n'est ajoutée en cours de sprint qu'avec l'accord de l'encadrant, en retirant
   une charge équivalente.
- Une user story non terminée en fin de sprint n'est pas comptée : elle retourne au backlog et
   l'encadrant décide de sa place dans le sprint suivant.
- À partir du sprint 3, la vélocité moyenne des sprints précédents sert à vérifier que le planning
   reste tenable ; tout écart est traité au point hebdomadaire.
- Les lots 2 et 3 sont la marge d'ajustement : en cas de retard, l'encadrant réduit le lot 3,
   jamais la qualité du lot 1 (tests, couverture, sécurité).

Calendrier indicatif

 Semaines       Sprint             Contenu                                            Ce qui devient testable

 1 et 2 (mois   Sprint 0 :         Backlog ordonné, user stories du lot 1             Pipeline CI et environnement
 1)             cadrage et         détaillées, cas d'utilisation, MCD et MLD v1,      dev opérationnels
                conception         architecture, dépôts, pipeline CI minimal,
                initiale           environnement dev

 3 et 4 (mois   Sprint 1           US-01, US-03 à US-06                               Fin du mois 1 : accueil,
 1)                                                                                   inscription, connexion et
                                                                                      navigation, testables en dev

 5 et 6 (mois   Sprint 2           US-02, US-07 à US-09, US-40                        Profils métier, CV, mot de
 2)                                                                                   passe oublié ; première
                                                                                      promotion en staging

 Semaines       Sprint           Contenu                                          Ce qui devient testable

 7 et 8 (mois   Sprint 3         US-10 à US-13, US-15                             Création d'offre et de tâches,
 2)                                                                               liste de mes offres

 9 et 10        Sprint 4         US-16 à US-18, US-20 à US-22                     Parcours complet : publier,
 (mois 3)                                                                         postuler, sélectionner

 11 et 12       Sprint 5         US-26 à US-29, US-34, US-35                      Suivi, livraison et validation,
 (mois 3)                                                                         messagerie, notifications

 13 et 14       Sprint 6         US-30, US-31, US-33, US-36, US-37, US-41         Paiement en séquestre (bac à
 (mois 3 et                                                                       sable), annulation, avis, litiges
 4)

 15 et 16       Sprint 7         US-44, US-50, US-51, US-53, US-54                Back-office ; recette du lot 1
 (mois 4)                                                                         (MVP) en staging

 17 et 18       Sprint 8         US-14, US-23 à US-25, US-45                      Quiz de compétences
 (mois 4 et
 5)

 19 et 20       Sprint 9         US-32, US-38, US-39, US-42, US-49, US-52         Lot 2 complet ; recette du lot
 (mois 5)                                                                         2 en staging

 21 et 22       Sprint 10        US-19, US-43, US-46 à US-48, US-55               Lot 3
 (mois 5 et
 6)

 23 et 24       Sprint 11 :      Corrections, performance, campagne               Version finale en production
 (mois 6)       stabilisation    complète de tests d'intrusion, documentation,
                                 mise en production (porte 3)

 25 et 26       Recette finale   Cahier de recette, procès-verbal, démo finale,   Recette complète du produit
 (mois 6)                        soutenances

Tester dès le mois 1
- Le pipeline CI est en place à la fin du sprint 0 : dès le sprint 1, chaque user story est livrée
   avec ses tests unitaires et d'intégration.
- À la fin de chaque sprint, la version est déployée en dev ; l'encadrant et l'accompagnateur
   Paterne testent eux-mêmes, sur l'application déployée, les user stories présentées en démo.
- À partir du sprint 2, chaque version acceptée en démo est promue en staging selon la porte 2
   (section 12.2) : la recette est continue, au lieu d'être concentrée en fin de projet.
- Les anomalies trouvées sont inscrites au backlog, et l'encadrant les priorise pour le sprint
   suivant.

## 15.3 Suivi
 Rituel         Fréquence et durée      Contenu                                   Trace

 Point          Chaque semaine, 10      Ce qui a été fait, ce qui est prévu, ce   Notes courtes de
 hebdomada      à 15 minutes par        qui bloque                                l'accompagnateur Paterne
 ire            équipe

 Rituel          Fréquence et durée     Contenu                                        Trace

 Démo de fin     Toutes les 2           Chaque équipe montre ce qui                    User stories présentées et
 de sprint       semaines               fonctionne réellement, sur l'application       acceptées ou refusées
                                        déployée, sans slides

 Rétrospecti     Toutes les 2           Ce qui a bien marché, ce qui n'a pas           Compte rendu écrit rendu à
 ve              semaines, faite par    marché, une action concrète pour le            l'accompagnateur Paterne
                 l'équipe elle-même     sprint suivant

 Indicateurs     En continu             Tickets terminés, commits et pull              Lus directement dans les
 objectifs                              requests par étudiant, revues de code          outils (GitHub), sans
                                        réalisées                                      déclaration manuelle

Les indicateurs servent à repérer tôt une équipe en difficulté ou un étudiant en retrait, pas à
classer les étudiants entre eux.

## 15.4 Évaluation individuelle
Pour éviter que deux étudiants portent toute l'équipe, la note de chaque étudiant combine une
part collective et une part individuelle.

 Composante              Ce qui est évalué                                                  Source

 Note d'équipe           La qualité des livrables de chaque phase et des démos              Livrables, démos de fin
                                                                                            de sprint, recette

 Contributions Git       Les commits, les pull requests ouvertes et fusionnées, les         Historique GitHub de
 individuelles           revues de code réalisées, les tickets terminés                     chaque dépôt

 Évaluation par les      La participation et la fiabilité de chaque membre, vues par        Questionnaire anonyme
 pairs                   les autres                                                         à chaque fin de sprint

 Questions               La compréhension par chaque étudiant de l'ensemble du              Soutenance
 individuelles à la      projet, y compris des parties qu'il n'a pas codées
 soutenance

Règles associées
- Chaque étudiant travaille avec son propre compte GitHub ; aucun commit n'est fait au nom
   d'un autre.
- Les contributions sont lues en qualité autant qu'en nombre : une pull request petite, testée et
   relue vaut mieux que de nombreux commits sans contenu.
- Un écart important entre l'évaluation par les pairs et les contributions Git est discuté avec
   l'équipe concernée.
- La pondération entre les composantes est fixée par l'encadrant dans la grille de notation
   (section 15.5), communiquée aux étudiants dès le début du projet.

## 15.5 Grille de notation
L'encadrant communique la grille de notation dès le lancement du projet, avant le cadrage.
Chaque étudiant sait ainsi dès le départ ce qui est évalué, comment et avec quel poids, ce qui
évite la plupart des contestations.

Règles d'usage de la grille
- Elle est remise par écrit à tous les étudiants lors de la séance de lancement, et reste
   accessible pendant tout le projet.
- Elle ne change pas en cours de projet ; une correction exceptionnelle est annoncée à tous,
   par écrit, avant l'évaluation concernée.
- Chaque note est justifiée critère par critère par rapport à la grille, et le détail est communiqué
   à l'étudiant.
- Une contestation se fait par écrit, en citant le critère concerné et les preuves (livrable, pull
   request, ticket, compte rendu).

Modèle de grille à compléter par l'encadrant

 Composante           Critères observés                                                                 Pondératio
                                                                                                        n

 Livrables de         Expression des besoins claire, user stories complètes, critères                   À fixer
 cadrage              d'acceptation vérifiables

 Livrables de         Diagrammes UML justes et cohérents entre eux, MCD et MLD justifiés,               À fixer
 conception           architecture argumentée, maquettes complétées

 Réalisation et       User stories livrées et fonctionnelles en démo, respect de la définition de «     À fixer
 démos de sprint      terminé », qualité du code

 Qualité et           Tests écrits selon les règles de la section 9.4, seuils de couverture atteints,   À fixer
 sécurité             pipeline CI/CD opérationnel, absence de vulnérabilité critique ou élevée

 Recette et           Cahier de recette, Swagger, Storybook, README, documentation de mise              À fixer
 documentation        en production

 Contributions Git    Régularité et qualité des commits et pull requests, revues de code réalisées,     À fixer
 individuelles        tickets terminés

 Évaluation par les   Moyenne des questionnaires anonymes de fin de sprint                              À fixer
 pairs

 Soutenance           Réponses aux questions sur l'ensemble du projet, y compris les parties non        À fixer
 individuelle         codées par l'étudiant

Le total des pondérations fait 100 %. L'encadrant précise aussi la part collective (note d'équipe)
et la part individuelle de la note finale.

Cahier des charges rédigé par David DOSSEH
Architecte Logiciel, Fondateur de IWEY School SARL
Le 7 octobre 2026 — version 1.0