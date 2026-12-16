# 02 — Audit du prototype ASIT (app + scrapper)

Date : 2026-12-16. Lecture seule. Sources : `F:\source\ASIT\ASIT` (branche `dev`, 68 commits, HEAD `43b60ff`) et `F:\source\ASIT\ASIT-web-scrapper` (checkout sur la branche `webscrapping_client`, HEAD `37bec6e`, et non `dev`). Les tickets viennent de `gh issue list -R Architecture-Studio-IT/ASIT --state all`. Rien n'a été installé ni exécuté.

## 1. Stack réelle et architecture effective

**App (`package.json`)** : Next.js ^15.5.12 (App Router, dossier `app/`), React 19.2.4, TypeScript ^5, Tailwind ^4, Konva ^10.2 + react-konva ^19.2 (canvas), lucide-react, Prisma ^7.4.2 + @prisma/client (PostgreSQL), ESLint 9, Prettier 3.8, commitlint + commitizen, typedoc.
Infra : `Dockerfile`, `docker-compose.yml` et `docker-compose.dev.yml` (app, Postgres, pgAdmin, RabbitMQ), `rabbitmq/definitions.json` et `rabbitmq.conf`, `db/` (consumer Go, 220 lignes dans `db/main.go`).

**Scrapper (`go.mod`)** : Go 1.25, goquery, chi v5, amqp091-go, go-redis v9, robfig/cron, robotstxt, modernc sqlite, x/crypto, yaml.v3. Front d'admin Vite/TS dans `web/`. `Orchestrator/orchestrator.py` : ancien orchestrateur Python.

**Architecture effective vs documentée** : le README décrit une plateforme de conception, de sélection matérielle et de chiffrage. Le code réel est un front Next.js autonome :
- Aucun API route ni server action dans `app/`. `grep` de `prisma` et `fetch(` dans `app/` : aucun résultat, donc l'app n'importe pas Prisma et n'appelle aucune API.
- Les données vivent dans `localStorage` (`app/dashboard/page.tsx:74`, `app/designer/useProjects.ts`) et dans des tableaux statiques (`app/marketplace/page.tsx:32`, `app/designer/designer-data.ts`).
- La chaîne côté données (scrapper → RabbitMQ → consumer Go `db/main.go` → Postgres) existe, mais l'UI n'est pas branchée dessus. Le ticket #58 « Switch from mockup to DB » est ouvert.
- Elasticsearch est documenté (#35, #41, #42) mais absent de l'app. Le scrapper l'évoque (`q.es`) mais le README du scrapper dit explicitement qu'il n'a aucun lien avec la base.

## 2. Fonctionnalités présentes

| Module | État | Preuve |
|---|---|---|
| Navbar / routes | Fonctionnel | `app/components/Navbar.tsx` (46 l.) |
| Éditeur de schéma réseau (canvas Konva : nœuds, liens, zoom, panneaux, sélection) | Fonctionnel côté client, persistance localStorage uniquement | `app/designer/*` (DesignerCanvas 378 l., useConnections 212 l., NodeShape, ConnectionLine, PropertiesPanel 352 l.) |
| Multi-projets (onglets) | Fonctionnel, localStorage | `app/designer/useProjects.ts`, `ProjectTabs.tsx` |
| Dashboard | Partiel : agrège le localStorage | `app/dashboard/page.tsx` (296 l.) |
| Marketplace / catalogue | Maquette statique (tableau de produits codé en dur, marques en dur) | `app/marketplace/page.tsx:32,145` |
| Catalogue d'équipements du designer | Maquette statique | `app/designer/designer-data.ts` (95 l.) |
| Authentification | Absente : table `User` seulement, next-auth non installé (#37 ouvert) | `prisma/schema.prisma`, `package.json` |
| Chiffrage / budget, export JSON (#57), documentation générée | Absents | aucun fichier correspondant |
| Pipeline catalogue (scrapper → queue → DB) | Fonctionnel côté backend, non consommé par l'UI | `db/main.go`, `docker-compose.yml` |

Volume : environ 3 070 lignes TS/TSX dans `app/`.

## 3. Modèle de données (`prisma/schema.prisma`)

Entités : `User`, `Manufacturer`, `Product` (sku unique, `product_type` en String libre), puis des tables 1-1 par type : `Product_server`, `Product_switch`, `Product_router`, `Product_access_point`.

Points forts :
- Séparation produit générique / spécifications par type.
- Colonnes `Json` pour les ports (`lan_ports`).
- `onDelete: Cascade`, `updatedAt`.

Points faibles :
- Aucun modèle pour projets, schémas, nœuds, liens, devis, organisation, prix ou stock. Le cœur métier (projet d'infrastructure, chiffrage) n'a pas de modèle.
- Seulement 4 types de produits, alors que les équipements IT sont plus variés (stockage, firewall, onduleur, etc.). Chaque nouveau type exige une table et une migration.
- `product_type` est un String sans enum.
- Noms de modèles en snake_case (`Product_server`) et mélange de styles (`manufacturer_id` à côté de `createdAt`).
- Ni rôles, ni multi-tenant, ni sessions.
- `User.passwordhash` sans consommateur.
- Commentaires mêlant français et anglais.
- Pas de dossier `prisma/migrations` : `db push` en CI (commit `f511b03`) au lieu de migrations versionnées. `migrate.config.mjs` et `prisma.config.ts` sont présents, mais `ls prisma` ne montre aucune migration.

## 4. Qualité

- **Tests** : 0 test pour l'app (recherche `*.test.*` / `*.spec.*` : 0). Le scrapper a 8 fichiers `_test.go`, soit de vrais tests unitaires (config, pipeline, icecat, scheduler, monitor).
- **Lint / format** : ESLint 9 + eslint-config-next, Prettier + plugin tailwind, commitlint (Conventional Commits).
- **CI** : `.github/workflows/commitlint.yml` et `labels.yml` seulement. Pas de CI build/lint/tests, ni pour l'app ni pour le scrapper.
- **Typage** : TypeScript, `tsconfig.json` présent. Le strict mode n'a pas été vérifié.
- **Secrets** :
  - Aucun `.env` n'est suivi par git dans l'app (`git ls-files | grep .env` ne retourne que `.env.exemple`, qui est vide de valeurs).
  - Dans le scrapper, `.env` existe en local mais n'est pas suivi (`git ls-files` : rien). Il contient des valeurs réelles (mots de passe RabbitMQ/Postgres, `AUTH_SECRET`, `CTL_MASTER_KEY`). Je n'ai pas relevé les valeurs.
  - `rabbitmq/definitions.json` est commité avec des hash de mots de passe RabbitMQ (SHA-256 salé). C'est à surveiller : fuite d'hash, pas de clair.
- **Auth** : absente côté app. Le scrapper a sa propre auth (`internal/auth`, `internal/api/auth.go`, x/crypto, `AUTH_SECRET`).
- **Doc** : typedoc configuré, mais le README est le seul vrai document.

## 5. Scrapper Go

- **Rôle** : client de catalogue autonome. Cron (`internal/sched`) → `scrape.discover` → `scrape.product` → workers → file RabbitMQ `products` (contrat dans `docs/MESSAGE-CONTRACT.md`, `SchemaVersion = 2`). Aucune connexion DB.
- **Sources** (`sites/`) : `icecat.yaml` (Open Icecat, API JSON, activé, quotidien) et `ldlcpro.yaml` (scraping HTML marchand, désactivé, gardé comme référence). Extraction pilotée par YAML (sélecteurs CSS ou projection de features Icecat).
- **Extras** : control plane (`cmd/ctl` : API chi, UI Vite, sqlite `cpdb`, Redis), monitoring, « healer » (`internal/healer`, `lmstudio`, `ghub`) qui propose des PR de correction de config via LLM local. Environ 10 600 lignes de Go.
- **Couplage** : faible avec l'app. Le seul lien est le message JSON `products` consommé par `db/main.go`. Mais le schéma Prisma de l'app et le contrat doivent rester alignés à la main. Dépendances d'exécution : RabbitMQ, Redis, éventuellement LM Studio et GitHub.
- **Dette** : `Orchestrator/orchestrator.py` et `utils` historiques. Le scrapper est sur une branche non fusionnée dans `dev` (checkout `webscrapping_client`). Pas de CI Go.
- **Licence** : les obligations Open Content License d'Icecat sont documentées dans `docs/ICECAT.md`. À valider juridiquement.

## 6. Verdict par élément (recommandation pour A3, pas une décision)

| Élément | Verdict | Justification |
|---|---|---|
| Éditeur Konva (`app/designer/*`) | Réutiliser comme référence (réécriture) | Bonne base d'UX et de hooks, mais sans persistance serveur ni tests, et couplé au localStorage |
| Dashboard / Marketplace / Navbar | Réutiliser comme référence (réécriture) | Maquettes statiques ; utiles comme maquette visuelle |
| Schéma Prisma | Réutiliser comme référence (réécriture) | L'idée produit + specs par type est bonne ; il manque projets, devis, auth, et il faut des migrations |
| Pipeline scrapper (Icecat + contrat de message) | Réutiliser tel quel (avec fusion de branche et CI) | Seul bloc fonctionnel et testé ; découplé |
| Scrapper : control plane, healer, UI admin | Réutiliser comme référence | Sur-dimensionné pour le MVP ; à reprendre si besoin |
| Moteur HTML + `ldlcpro.yaml` | Abandonner (garder en référence) | Source désactivée, scraping marchand juridiquement fragile |
| `db/main.go` (consumer) | Réutiliser comme référence | Doit suivre le nouveau schéma |
| `Orchestrator/orchestrator.py` | Abandonner | Remplacé par le consumer Go |
| docker-compose + RabbitMQ config | Réutiliser comme référence | Bonne base ; à nettoyer (hash de mots de passe commités) |
| Elasticsearch (documenté seulement) | Abandonner pour l'instant | Aucun code |
| Commitlint, Prettier, ESLint, labels | Réutiliser tel quel | Conventions déjà alignées avec la mission |
| Typedoc | À arbitrer | Peu de valeur sans JSDoc |

## 7. Risques pour la refonte

1. L'app est surtout du front : le travail réel (API, persistance, auth, chiffrage) est entièrement à faire malgré les apparences.
2. Zéro test et zéro CI sur l'app : tout héritage de code sans filet.
3. Le modèle de données ne couvre pas le domaine (pas de projet, de devis, d'utilisateur réel) ; migrer implique de repartir de zéro sur les migrations (pas d'historique).
4. Divergence de branches : le scrapper utile n'est pas sur `dev`. Risque de perdre ou de dupliquer du travail.
5. Hash de mots de passe RabbitMQ commités (`rabbitmq/definitions.json`) ; `.env` local avec secrets réels dans le scrapper : vérifier l'historique git avant de reprendre quoi que ce soit.
6. Dépendances de runtime lourdes du scrapper (RabbitMQ, Redis, LM Studio, GitHub) ; coût d'exploitation à justifier pour un MVP.
7. Source de données dépendante d'Icecat (licence, quotas, couverture réelle non vérifiée) ; le catalogue du marketplace est factice.
8. Écart doc/code (Elasticsearch, next-auth, export) : ne pas se fier au README ni aux tickets fermés sans vérifier le code.
9. Tickets : 33 issues listées sur le prototype, 7 ouvertes (#58, #57, #44, #42, #39, #37, #17) ; aucune ne couvre le chiffrage.
