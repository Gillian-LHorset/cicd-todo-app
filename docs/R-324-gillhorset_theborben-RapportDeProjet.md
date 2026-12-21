# Rapport de projet — Todo App

## Mise en place d’un déploiement CI/CD avec GitHub Actions

| Champ | Valeur |
| --- | --- |
| Module | P_DevOps 324 — ICT-324 |
| Projet | Todo App / `cicd-todo-app` |
| Sujet du CDC | Mise en place du déploiement CI/CD avec GitHub Actions |
| Source du CDC | [`docs/CdC-Todo-App-324.pdf`](./CdC-Todo-App-324.pdf) |
| Journal de travail | [`docs/J-324-gillhorset-JDT.xltx`](./J-324-gillhorset-JDT.xltx) |
| Format de ce livrable | Markdown |

> **Note de lecture.** Les résultats locaux sont distingués des résultats GitHub Actions. Les captures d’écran, les badges et les statuts des déploiements ne sont pas déduits du code : ils doivent être relevés dans GitHub Actions avant la remise finale.

## Sommaire

1. [Introduction](#1-introduction)
2. [Description de l’application](#2-description-de-lapplication)
3. [Installation, exploitation et environnements](#3-installation-exploitation-et-environnements)
4. [Workflows CI/CD](#4-workflows-cicd)
5. [Tests, qualité et couverture](#5-tests-qualité-et-couverture)
6. [Rapport de déploiement](#6-rapport-de-déploiement)
7. [Corrections et retour d’expérience](#7-corrections-et-retour-dexpérience)
8. [Usage de l’intelligence artificielle](#8-usage-de-lintelligence-artificielle)
9. [Conclusion et annexes](#9-conclusion-et-annexes)

## 1. Introduction

Le projet **Todo App** consiste à mettre en place une application web de gestion de tâches ainsi qu’une chaîne d’intégration et de déploiement continus (CI/CD) avec GitHub Actions. Le cahier des charges demande notamment :

- une interface responsive en Vue.js et Tailwind CSS ;
- une API Node.js/Express persistante avec MySQL ;
- des audits de dépendances, du linting et des tests ;
- des tests frontend sur Chrome, Firefox et Edge ;
- un déploiement automatique sur l’infrastructure de test après un push sur `main` ;
- un déploiement de production uniquement manuel ;
- une optimisation par parallélisation et mise en cache ;
- une documentation technique et fonctionnelle dans `docs/`.

Ce rapport décrit l’architecture de l’application, les commandes d’exploitation, les workflows réellement présents dans le dépôt et les vérifications effectuées. Il ne remplace pas le journal de travail individuel ni les preuves visualisées dans GitHub Actions.

## 2. Description de l’application

### 2.1 Buts et fonctionnalités

Todo App permet à un utilisateur de :

- créer un compte et se connecter ;
- consulter et modifier son profil ;
- supprimer son compte ;
- créer, lister, rechercher, modifier et supprimer ses tâches ;
- utiliser une interface responsive avec un thème clair ou sombre.

Les tâches sont rattachées à l’utilisateur authentifié. L’API contrôle cette appartenance dans les requêtes de lecture, de modification et de suppression.

### 2.2 Technologies utilisées

| Couche | Technologies |
| --- | --- |
| Frontend | Vue 3, TypeScript, Vite, Vue Router, Pinia, Tailwind CSS |
| Backend | Node.js, Express, Sequelize |
| Base de données de production | MySQL |
| Authentification | JWT avec algorithme RS256, mots de passe hachés avec bcrypt |
| Tests backend | Jest, Supertest, SQLite en mémoire pour les tests |
| Tests frontend | Cypress E2E, Vitest pour les tests unitaires lorsque ceux-ci sont ajoutés |
| Conteneurisation locale | Docker Compose |
| CI/CD | GitHub Actions, npm, actions/checkout, actions/setup-node |
| Déploiement distant | VM Ubuntu, Tailscale, SSH, rsync, PM2 |

### 2.3 Architecture générale

```mermaid
flowchart LR
    U[Utilisateur] --> F[Frontend Vue 3 / Vite]
    F -->|Requêtes HTTP /api| B[API Node.js / Express]
    B --> M[Sequelize]
    M --> DB[(MySQL)]
    B --> AUTH[Middleware JWT RS256]
    T[Tests Jest] -->|SQLite en mémoire| DBT[(Base de test)]
```

Le frontend communique avec l’API via des requêtes HTTP relatives (`/api/...`). En développement, Vite utilise un proxy vers `http://localhost:3000`. Le backend initialise la connexion Sequelize, les modèles et les routes dans `backend/app.js`.

### 2.4 Structure du dépôt

```text
cicd-todo-app/
├── backend/                 # API Express, modèles, configuration et tests Jest
├── frontend/                # Application Vue 3 et tests Cypress
├── docs/                    # CDC, journal de travail et documentation Markdown
├── .github/workflows/       # Workflows CI et déploiements
├── docker-compose.yaml      # Services Docker locaux
├── .gitignore
└── README.md
```

### 2.5 API exposée

| Méthode et route | Authentification | Fonction |
| --- | --- | --- |
| `POST /api/user` | Non | Créer un utilisateur |
| `GET /api/user` | JWT | Lire le profil courant |
| `PATCH /api/user` | JWT | Modifier le profil courant |
| `DELETE /api/user` | JWT | Supprimer le compte courant |
| `POST /api/auth` | Non | Se connecter et obtenir un JWT |
| `POST /api/todo` | JWT | Créer une tâche |
| `GET /api/todo` | JWT | Lister les tâches de l’utilisateur |
| `GET /api/todo/search?q=...` | JWT | Rechercher des tâches |
| `PATCH /api/todo/:id` | JWT | Modifier une tâche appartenant à l’utilisateur |
| `DELETE /api/todo/:id` | JWT | Supprimer une tâche appartenant à l’utilisateur |
| `GET /api/hello` | Non | Vérifier le service et lire sa version |

En mode test, `POST /test/reset` permet de réinitialiser la base entre les tests E2E. Cette route n’est montée que lorsque `NODE_ENV=test`.

### 2.6 Persistance des données

Le modèle `User` contient notamment l’adresse email unique, le mot de passe haché et les informations de profil. Le modèle `Todo` contient le texte, la date, l’état `completed` et la clé `user_id` qui relie la tâche à son utilisateur.

En production, la connexion est définie par `DB_URL` ou par les variables `DB_HOST`, `DB_USER`, `DB_NAME`, `DB_PASSWORD` et `DB_PORT`. En mode test, Sequelize utilise SQLite avec `storage: ':memory:'`, ce qui évite d’avoir besoin d’un serveur MySQL pour Jest.

## 3. Installation, exploitation et environnements

### 3.1 Prérequis

- Node.js 22 et npm, utilisés par les workflows ;
- un serveur MySQL pour l’exécution normale de l’API ;
- Git et un compte GitHub pour le CI/CD ;
- Docker Compose pour les services locaux ;
- pour les déploiements distants : une VM Ubuntu accessible en SSH et Tailscale.

### 3.2 Backend

```bash
cd backend
npm ci

# Exemple de configuration locale, avec des valeurs à adapter :
DB_URL="mysql://UTILISATEUR:MOT_DE_PASSE@HOTE:3306/NOM_BASE" \
  npm start
```

Les autres commandes utiles sont :

```bash
# Démarrer l'API en mode test pour les tests E2E
npm run start:e2e

# Tests Jest en développement
npm run test:dev

# Tests Jest en CI avec couverture
npm run test:ci

# Audit et lint sans modification automatique du code
npm audit --audit-level=high
npx eslint .
```

La commande `npm run lint` ajoute l’option `--fix` ; le workflow utilise donc `npx eslint .` pour contrôler le code sans le modifier.

### 3.3 Frontend

```bash
cd frontend
npm ci
npm run dev
```

Commandes de build et de vérification :

```bash
# Vérification de types et build de production
npm run build

# Build Vite seul
npm run build-only

# Tests unitaires Vitest
npm run test:unit

# Tests E2E Cypress sur Chrome en local
npm run e2e:run

# Audit et lint
npm audit --audit-level=high
npx eslint .
```

### 3.4 Services Docker

```bash
docker compose up -d
docker compose down
```

Le fichier `docker-compose.yaml` provisionne MySQL, Redis et MongoDB avec des volumes persistants. La version actuelle de l’API utilise MySQL via Sequelize ; Redis et MongoDB sont des services disponibles dans l’infrastructure locale, mais ne sont pas utilisés par les contrôleurs actuels.

### 3.5 Environnements

| Environnement | Exécution | Base et ports | Particularités |
| --- | --- | --- | --- |
| Développement | Postes locaux | MySQL via `DB_URL` ; API sur `3000` | Vite et rechargement à chaud |
| Tests | GitHub Actions et postes de développement | SQLite en mémoire pour Jest ; API E2E sur `3000` | Frontend preview sur `4173`, tests Cypress multi-navigateurs |
| Staging | VM dédiée `/var/www/todo/staging` | API vérifiée sur `8080` | PM2 `todo-staging`, fichier `/etc/todo/staging.env` par défaut |
| Production | VM dédiée `/var/www/todo/production` | API vérifiée sur `80` | PM2 `todo-production`, fichier `/etc/todo/production.env` |

Les déploiements compilent le frontend avec `vite build --base=/`. Ils inscrivent le court SHA du commit dans la page et dans `backend/VERSION`, puis vérifient que l’API et la page servent bien cette version.

## 4. Workflows CI/CD

### 4.1 Déclencheurs

| Workflow | Déclencheur | Condition de déploiement |
| --- | --- | --- |
| `CI/CD Todo App` (`.github/workflows/test.yml`) | Push sur `main` ou `workflow_dispatch` | Aucun déploiement direct : il exécute les contrôles et le build |
| `Déploiement staging` (`.github/workflows/deploy-staging.yml`) | Fin du workflow CI sur `main`, ou dispatch manuel | CI terminée avec `success` et `head_branch == main`, ou dispatch manuel sur `main` |
| `Déploiement production` (`.github/workflows/deploy-production.yml`) | `workflow_dispatch` uniquement | Job exécuté seulement si `github.ref == refs/heads/main` |

La publication GitHub Pages n’est pas utilisée. Les déploiements staging et production ciblent les VM dédiées.

### 4.2 Schéma de flux

```mermaid
flowchart TD
    P[Push sur main] --> CI[Workflow CI/CD Todo App]
    MC[Déclenchement manuel CI] --> CI
    CI --> B[run_backend<br/>audit, ESLint, Jest]
    CI --> E[cypress-run<br/>Chrome, Firefox, Edge]
    CI --> F[build frontend<br/>audit, ESLint, Vite]
    CI -->|"conclusion = success<br/>et head_branch = main"| S[Déploiement staging]
    MS[Dispatch staging sur main] --> S
    S --> VS[VM staging<br/>Tailscale, SSH, rsync, PM2]
    MP[Dispatch production sur main] --> PS[Déploiement production]
    PS --> VP[VM production<br/>Tailscale, SSH, rsync, PM2]
```

Les trois jobs de la CI sont indépendants dans le YAML. Le workflow de staging attend la **conclusion globale** du workflow CI via `workflow_run`, et non une dépendance `needs` entre les jobs.

### 4.3 Job backend `run_backend`

1. Récupération du code avec `actions/checkout`.
2. Configuration de Node.js 22 avec `actions/setup-node` et cache npm basé sur `backend/package-lock.json`.
3. Installation reproductible des dépendances avec `npm ci`.
4. Audit avec `npm audit --audit-level=high`.
5. Contrôle du code avec `npx eslint .`.
6. Exécution de Jest avec `npm run test:ci`, qui active la couverture.

Une commande en échec fait échouer le job et empêche la conclusion globale de la CI d’être un succès.

### 4.4 Job frontend `cypress-run`

Ce job utilise une matrice de trois navigateurs : **Chrome, Firefox et Edge**. Les options `fail-fast: false` et `max-parallel: 3` permettent d’exécuter les trois jobs en parallèle sans arrêter les autres navigateurs après un échec.

Pour chaque navigateur :

1. récupération du code et installation des dépendances backend ;
2. démarrage de l’API avec `npm run start:e2e` ;
3. attente de `POST /test/reset` jusqu’à ce que le backend soit prêt ;
4. installation des dépendances frontend ;
5. build Vite en mode `test`, puis démarrage de `vite preview` sur le port `4173` ;
6. attente de la disponibilité du frontend ;
7. exécution de `cypress run` sur le navigateur de la matrice ;
8. téléversement des captures d’écran Cypress en cas d’échec.

### 4.5 Job frontend `build`

Le job `build` :

1. récupère le code ;
2. installe les dépendances frontend avec `npm i` ;
3. exécute l’audit avec un seuil `high` ;
4. contrôle le code avec ESLint ;
5. compile le frontend avec `npx vite build`.

Pour améliorer la reproductibilité, `npm ci` pourrait être utilisé ici comme dans les autres jobs, mais cette modification ne fait pas partie de la rédaction du présent rapport.

### 4.6 Optimisations

- matrice Cypress en parallèle sur trois navigateurs ;
- cache npm de `actions/setup-node` pour le backend en CI et le frontend dans les déploiements ;
- groupe `concurrency` distinct pour staging et production afin d’éviter deux déploiements simultanés vers le même environnement ;
- les dépendances sont installées avec `npm ci` dans les jobs backend, Cypress et déploiement.

### 4.7 Étapes communes des déploiements staging et production

1. Récupérer le SHA à déployer.
2. Vérifier la présence des variables et secrets nécessaires, sans afficher leurs valeurs.
3. Installer Node.js 22 avec cache npm et compiler le frontend.
4. Inscrire le SHA court dans le frontend et dans `backend/VERSION`.
5. Rejoindre Tailscale avec un nœud éphémère et un tag limité.
6. Configurer SSH avec la clé privée et l’empreinte d’hôte attendue.
7. Copier le frontend et le backend avec `rsync`, en excluant les fichiers `.env`, `node_modules`, `tests`, `coverage` et `.pm2`.
8. Installer les dépendances de production avec `npm ci --omit=dev` et recharger PM2.
9. Vérifier `/api/hello` et la version de la page sur la VM.
10. Quitter Tailscale avec `if: always()` afin de libérer le nœud même après un échec.
11. Effectuer éventuellement un contrôle HTTP public et rédiger un résumé dans `$GITHUB_STEP_SUMMARY`.

| Élément | Staging | Production |
| --- | --- | --- |
| Répertoire cible | `/var/www/todo/staging` | `/var/www/todo/production` |
| Port API contrôlé | `8080` | `80` |
| Nom PM2 | `todo-staging` | `todo-production` |
| Déclenchement | CI réussie sur `main` ou dispatch manuel sur `main` | Dispatch manuel sur `main` uniquement |

### 4.8 Secrets et variables

Les workflows distinguent les secrets GitHub des variables non sensibles :

| Type | Exemples utilisés |
| --- | --- |
| Secrets | `TS_OAUTH_CLIENT_ID`, `TS_OAUTH_SECRET`, `SSH_PRIVATE_KEY` |
| Variables | `VM_HOST`, `TS_TAG`, `SSH_KNOWN_HOSTS`, `PROD_URL`, `STAGING_URL` |
| Permissions | `contents: read` |

Les fichiers `.env` sont exclus des copies `rsync`. Les environnements GitHub `staging` et `production` peuvent également être utilisés pour appliquer des validations avant déploiement.

## 5. Tests, qualité et couverture

### 5.1 Stratégie de test

| Niveau | Outil | Contenu |
| --- | --- | --- |
| Backend | Jest et Supertest | Authentification, utilisateurs, tâches et middleware d’authentification |
| Frontend E2E | Cypress | Inscription, connexion, déconnexion, tâches et profil |
| Navigateurs | Matrice GitHub Actions | Chrome, Firefox et Edge |
| Frontend unitaire | Vitest | Script `test:unit` disponible dans `frontend/package.json` |
| Qualité | npm audit et ESLint | Vulnérabilités de dépendances et erreurs de code |

### 5.2 Vérification locale du backend

La commande suivante a été exécutée pour ce rapport :

```bash
cd backend
npm run test:ci
```

Résultat obtenu :

- **3 suites de tests réussies** ;
- **15 tests réussis** ;
- aucun test en échec.

Les tests Cypress et les déploiements distants n’ont pas été exécutés dans cette session de rédaction.

### 5.3 Couverture backend locale

`npm run test:ci` produit les rapports HTML, texte et Cobertura dans `backend/coverage/`. Le rapport HTML local est `backend/coverage/index.html`; ce dossier est ignoré par Git.

| Indicateur | Couverture locale |
| --- | ---: |
| Statements | 75,40 % (187/248) |
| Branches | 43,58 % (34/78) |
| Functions | 59,57 % (28/47) |
| Lines | 76,13 % (185/243) |

Ces valeurs sont une **mesure locale**, et non la capture d’un run GitHub Actions ou d’un badge Codecov. Le rapport CI correspondant doit être joint depuis l’onglet Actions.

### 5.4 Couverture frontend

Le workflow Cypress actuel exécute les tests E2E mais ne produit pas de rapport de couverture frontend. Codecov et les badges de couverture sont des options du CDC et ne sont pas configurés dans le dépôt. Aucun pourcentage frontend ne doit donc être inventé dans ce rapport.

## 6. Rapport de déploiement

| Environnement | Statut dans cette session | Conclusion |
| --- | --- | --- |
| Staging | Non exécuté | La configuration prévoit un déploiement après une CI réussie sur `main` |
| Production | Non exécuté | La configuration impose un dispatch manuel depuis `main` |

Les vérifications prévues après copie sont :

- la réponse de `/api/hello` contient le SHA court attendu ;
- la page compilée contient `Version <SHA court>` ;
- le service public peut être contrôlé si `STAGING_URL` ou `PROD_URL` est défini.

Les captures des résumés `$GITHUB_STEP_SUMMARY`, les logs des runs et les statuts effectifs sont à annexer depuis GitHub Actions. Aucun succès de déploiement distant n’est affirmé sans ces preuves.

## 7. Corrections et retour d’expérience

L’historique Git permet de suivre les corrections importantes demandées par le CDC :

| Commit | Correction |
| --- | --- |
| `6c28b78`, `824a72c`, `6b54767` | Corrections des vulnérabilités npm audit frontend et backend |
| `c11de91`, `8dc6ea2` | Mise à jour des dépendances et overrides pour les dépendances transitives |
| `491fcac`, `2a0e9c2`, `d363963`, `0b2643a` | Stabilisation des builds, de l’attente des services et des tests Cypress, notamment sous Firefox |
| `00d0b9f` | Adaptation des assertions Jest aux réponses API encapsulées dans `user` |
| `bd3042a` | Ajout des tests Jest, suppression du job Docker sans test et restriction des déploiements à `main` |

Les principaux enseignements sont :

- les audits doivent être exécutés dans le répertoire du package concerné ;
- les tests E2E ont besoin de services réellement accessibles et d’attentes de disponibilité ;
- les navigateurs peuvent nécessiter des adaptations spécifiques, sans supprimer les tests des autres navigateurs ;
- les secrets ne doivent pas être copiés sur la VM avec le code ;
- un déploiement doit être vérifié par une version lisible, pas seulement par la copie des fichiers.

## 8. Usage de l’intelligence artificielle

Une assistance IA, Mistral Vibe, a été utilisée comme support pour :

- la lecture et l’analyse du cahier des charges ;
- l’examen des workflows GitHub Actions et des scripts du projet ;
- la proposition de corrections du pipeline ;
- la rédaction et la structuration de ce rapport.

L’IA ne remplace pas la compréhension du projet. Les commandes, les tests et les configurations doivent rester explicables et vérifiables par chaque membre de l’équipe. Les résultats présentés dans ce document sont ceux effectivement observables localement ; les preuves externes sont signalées comme telles.

## 9. Conclusion et annexes

Le projet met en place une application Todo complète et trois workflows GitHub Actions : une CI avec audits, linting, Jest, Cypress multi-navigateurs et build, puis deux workflows de déploiement vers des VM via Tailscale, SSH, rsync et PM2. Le staging est conditionné à une CI réussie sur `main`, tandis que la production reste manuelle et limitée à `main`.

Les tests backend locaux sont au vert et une couverture est produite. Les principaux points restant à documenter avec des preuves visuelles sont les runs GitHub Actions, les déploiements staging et production, ainsi que les captures de couverture demandées par le CDC.

### Annexes à joindre avant remise

- [ ] Capture du tableau des workflows GitHub Actions et de leurs statuts ;
- [ ] Captures des résumés de déploiement staging et production ;
- [ ] Capture du rapport de couverture backend du run CI ;
- [ ] Rapport de couverture frontend ou mention explicite de son absence, si cette option est retenue ;
- [ ] Lien vers la release GitHub contenant le code source et les workflows commentés ;
- [ ] Lien vers le tableau GitHub Project de type Kanban ;
- [ ] Export ou conversion de ce rapport Markdown au format PDF demandé par le CDC.

### Correspondance avec les livrables du CDC

| Exigence du CDC | Section du rapport |
| --- | --- |
| Introduction | 1 |
| Description de l’application, technologies, fonctionnement et architecture | 2 |
| Actions backend/frontend et environnements | 3 |
| Étapes des workflows CI/CD | 4 |
| Schéma de flux avec conditions et dépendances | 4.2 |
| Rapport de déploiement | 6 |
| Couverture et explications | 5 |
| Captures GitHub Actions et déploiements | Annexes à joindre |
| Usage de l’IA | 8 |
| Conclusion | 9 |
