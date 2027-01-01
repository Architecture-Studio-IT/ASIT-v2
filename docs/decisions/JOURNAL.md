# Journal des décisions ASIT-v2

Ce fichier est la mémoire des décisions du projet. Il est lu par tous les agents avant toute décision.

## Règles
- Toute décision (technique, organisation, périmètre) prise par un agent ou un humain est ajoutée en
  FIN de fichier, avec l'identifiant suivant : `DEC-NNNN` (4 chiffres, max existant + 1, jamais réutilisé,
  jamais renuméroté).
- Une décision n'est jamais supprimée : on la marque « Remplacée par DEC-XXXX » et on en écrit une nouvelle.
- Le script `scripts/ci/check_decision_ids.py` (workflow `decision-journal`) vérifie le format des titres,
  l'unicité, l'ordre strictement croissant et la validité des renvois « Remplacée par ».
- Format exact d'une entrée :

```
## DEC-0007 — Titre court
- Date : AAAA-MM-JJ
- Statut : Active | Remplacée par DEC-XXXX | Abandonnée
- Ticket : #<n° issue ASIT-v2>
- Contexte : …
- Décision : …
- Alternatives écartées : …
- Conséquences : …
```

## DEC-0001 — Nouvelle base du dépôt : fork ASIT-v2, main orpheline
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : le prototype (Next.js/Prisma/Go) a été écrit avant la Track Solution ; la refonte part d'une base saine.
- Décision : développement dans le fork `Architecture-Studio-IT/ASIT-v2` ; `main` est une branche orpheline (historique neuf) et branche par défaut ; l'ancien `dev` du prototype est conservé en lecture sous `legacy/prototype-dev`. Les autres branches héritées du fork ont été supprimées (elles subsistent dans `Architecture-Studio-IT/ASIT`). Choix utilisateur du 2026-12-16.
- Alternatives écartées : repartir de `dev` du prototype ; garder l'historique du prototype sur `main`.
- Conséquences : le code du prototype reste consultable (`legacy/prototype-dev`) mais n'est pas la base ; la suppression des branches `tauri-demo` et `typedoc` (non listées nommément dans le brief) a été faite aussi car elles existent dans le dépôt d'origine. Pour éviter tout force-push, `main` a été supprimée puis recréée (orpheline) après avoir basculé temporairement la branche par défaut sur `legacy/prototype-dev`.

## DEC-0002 — Format et règles des identifiants de décision
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : plusieurs agents écrivent en parallèle dans le même journal ; il faut éviter les collisions et les ambiguïtés.
- Décision : identifiants `DEC-NNNN` (4 chiffres), max existant + 1, jamais réutilisés ni renumérotés, strictement croissants dans le fichier ; décisions jamais supprimées (statut « Remplacée par DEC-XXXX »). Contrôle automatique par `scripts/ci/check_decision_ids.py` en CI sur le merge ref des PR, ce qui fait échouer une PR concurrente qui réutilise un id.
- Alternatives écartées : un fichier par décision (ADR) ; ids par hash ou date.
- Conséquences : en cas de collision, la PR mergée en second doit renuméroter son entrée (non encore mergée) avant merge.

## DEC-0003 — Langues
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : équipe francophone, outillage et écosystème anglophones.
- Décision : documentation, tickets et journal des décisions en français ; code, identifiants, noms de branches et messages de commit en anglais, au format Conventional Commits.
- Alternatives écartées : tout en anglais ; tout en français.
- Conséquences : les modèles d'issues et de PR sont en français ; les titres de commits/PR en anglais.

## DEC-0004 — Workflow ticket obligatoire
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : le développement est piloté par des agents IA qui suivent le GitHub Project « ASIT Orga » (n°1), synchronisé avec Blame.
- Décision : toute tâche a une issue du dépôt ASIT-v2 dans le Project n°1 (jamais de draft issue) ; si elle n'existe pas elle est créée avant de commencer. Statuts Backlog → Ready → In progress → In review → Done (noms identiques à Blame, non renommables). Branche `<type>/<n°issue>-<slug>`, PR avec `Closes #<n°>`, merge squash une fois les checks verts. Travail hors périmètre découvert → nouveau ticket.
- Alternatives écartées : travail sans ticket ; draft issues du Project.
- Conséquences : détails et commandes `gh` dans `CLAUDE.md`.

## DEC-0005 — CI : runner self-hosted Windows + contrôles légers sur ubuntu-latest
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : besoin de lancer les tests sans consommer de minutes GitHub Actions et avec la machine de développement Windows.
- Décision : un runner GitHub Actions self-hosted Windows installé comme service (choix utilisateur) exécute les tests ; les contrôles légers (ex. journal des décisions) restent sur `ubuntu-latest`. L'installation du runner relève de la tâche R1, la CI applicative de A4.
- Alternatives écartées : tout sur runners hébergés GitHub.
- Conséquences : le dépôt étant public, les PR de forks ne doivent pas exécuter de code sur le runner self-hosted (à traiter par A4).

## DEC-0006 — Traitement des éléments du prototype dans le Project n°1
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : le Project n°1 contenait 6 éléments ouverts (statuts Backlog/Ready/In review) du dépôt prototype `ASIT` (#37, #39, #42, #44, #57, #58) qui seraient importés dans Blame et pollueraient le backlog de la refonte.
- Décision : ces 6 éléments sont archivés dans le Project (réversible, `gh project item-archive`) et chaque issue reçoit le commentaire « Remplacé par la refonte ASIT-v2 ». Les issues du prototype ne sont ni fermées ni modifiées autrement ; les éléments déjà « Done » restent en place.
- Alternatives écartées : fermer les issues ; les laisser dans le Project.
- Conséquences : le Project ne contient plus d'élément ouvert du prototype ; le besoin fonctionnel éventuel est repris par le backlog (A5).

## DEC-0007 — Identifiants de statut du Project écrits en dur dans CLAUDE.md
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : chaque agent aurait sinon à redécouvrir les ids des champs Status/Priority/Size via `gh project field-list`.
- Décision : les ids du Project (projet, champ Status et ses options, Priority, Size) sont copiés dans `CLAUDE.md`.
- Alternatives écartées : les redécouvrir à chaque tâche.
- Conséquences : si le champ Status est recréé ou ses options modifiées, `CLAUDE.md` doit être mis à jour.

## DEC-0008 — Labels
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : besoin de classer les issues par type et par zone.
- Décision : labels `type:story`, `type:task`, `type:bug`, `type:epic` et `area:docs`, `area:ci`, `area:infra`, `area:backend`, `area:frontend`, `area:desktop`, `area:data`, `area:catalog`, `area:design` (la stack n'étant pas choisie, les zones sont génériques ; A3/A5 pourront en ajouter).
- Alternatives écartées : labels spécifiques à une techno.
- Conséquences : les modèles d'issues appliquent automatiquement le label `type:*`.

## DEC-0009 — TypeScript partout, livraison web et desktop, Node 24 LTS
- Date : 2026-12-16
- Statut : Active
- Ticket : #4
- Contexte : exigences utilisateur E1 (web et desktop, maximum de code partagé), E3 (agents IA) et E5 (petite équipe). Le plan 2026 prévoyait TypeScript côté front et Go côté back ; l'équipe ne connaît pas Go. Défaut Q1 d'A1 remplacé par le choix utilisateur du 2026-12-16.
- Décision : TypeScript strict dans tout le dépôt (client, serveur, desktop, scripts), sur Node.js 24 LTS. L'application est livrée en web (SPA) et en desktop à partir du même code applicatif et de la même UI. Détail : `docs/architecture/STACK_ET_ARCHITECTURE.md` §2.1 (score 53/55) et §9 (exigence 1).
- Alternatives écartées : TypeScript + Go (37), TypeScript + Rust/Tauri (33).
- Conséquences : le domaine est partagé entre client et serveur ; plus de 95 % du code client est commun au web et au desktop.

## DEC-0010 — Architecture hexagonale, view-models headless, contrôle des dépendances en CI
- Date : 2026-12-16
- Statut : Active
- Ticket : #4
- Contexte : exigence E2 (UI séparée et remplaçable intégralement) ; la maquette change pendant la bêta (v2 le 28/02/2027, v3 le 30/04/2027).
- Décision : couches `domain` → `application` (cas d'usage + ports) → `presenters` (view-models headless, contrat `getSnapshot`/`subscribe`) → `ui-*` ; adaptateurs à la périphérie. Les view-models n'émettent que des codes ; les textes sont dans l'UI. Les règles (§4) sont contrôlées par pnpm strict et dependency-cruiser (`pnpm lint:arch`) ; un paquet `ui-probe` prouve qu'une seconde UI se branche sans rien d'autre que `presenters`. Détail : §3.2, §3.3, §4.
- Alternatives écartées : MVC classique avec logique dans les composants ; état d'écran dans des hooks React ; eslint-plugin-boundaries et règles Nx (moins complets que dependency-cruiser).
- Conséquences : les critères d'acceptation se testent au niveau des view-models, en Node, sans DOM. Remplacer l'UI revient à créer `packages/ui-<x>` et à changer deux lignes de montage. A4 doit reprendre les noms de règles du §4.

## DEC-0011 — Desktop avec Electron
- Date : 2026-12-16
- Statut : Active
- Ticket : #4
- Contexte : exigence E1 ; besoin d'un logiciel lourd avec un seul outil d'e2e et sans second langage.
- Décision : shell desktop Electron (electron-vite, electron-builder). Le renderer est le bundle local de l'application web (protocole `app://`), main et preload en TypeScript, IPC à liste fermée validée par Zod, `contextIsolation` et `sandbox` actifs. Bêta sur Windows x64 (NSIS) et Linux (AppImage) ; macOS hors bêta. Détail : §2.2, §3.6, §3.7.
- Alternatives écartées : Tauri 2 (Rust inconnu de l'équipe, rendu dépendant de la WebView de l'OS, second outil d'e2e) ; PWA installable seule (éliminée par E1).
- Conséquences : binaire d'environ 100 Mo et surface d'attaque à durcir ; Playwright pilote Electron (spike validé) donc un seul outil d'e2e. La signature de code Windows relève du ticket #9.

## DEC-0012 — React 19 + Vite (SPA) + React Router, Tailwind CSS 4 + shadcn/ui, jetons de design
- Date : 2026-12-16
- Statut : Remplacée par DEC-0049
- Ticket : #4
- Contexte : application derrière authentification (ni SEO ni SSR utiles), équipe qui connaît React, exigence E2.
- Décision : SPA React 19 avec Vite et React Router (mode SPA) ; kit Tailwind CSS 4 + shadcn/ui (Radix) pour l'accessibilité clavier/ARIA ; couleurs, typographie et espacements de `DESIGN.md` dans le paquet `design-tokens`, source unique de la charte. Détail : §2.3.
- Alternatives écartées : Next.js (mêle UI et accès aux données, contredit E2, pas de WebSocket), Vue/Nuxt, Svelte/SvelteKit, TanStack Router, MUI, Mantine.
- Conséquences : le même bundle se charge dans Electron et se sert en statique sur le web ; passer à un autre framework reste possible sans toucher au cœur.

## DEC-0013 — Éditeur de schéma : React Flow, elkjs, exports rendus depuis le modèle
- Date : 2026-12-16
- Statut : Active
- Ticket : #4
- Contexte : le prototype utilisait Konva (canvas), peu accessible et opaque pour les tests ; besoin de disposition automatique (F04) et d'exports identiques quelle que soit l'UI.
- Décision : `@xyflow/react` (React Flow, MIT, nœuds DOM) pour l'écran ; disposition automatique par elkjs derrière le port `LayoutEngine` ; exports SVG/PNG générés depuis le modèle du domaine par un moteur de rendu SVG en TypeScript pur (`packages/exporters`), jamais par capture du DOM. Détail : §2.4.
- Alternatives écartées : Konva/react-konva, JointJS, tldraw (licence de production), dagre (pas de zones), html-to-image.
- Conséquences : accessibilité clavier et sélecteurs Playwright stables ; exports déterministes testables par snapshot ; risque de performance au-delà de 300 nœuds suivi au §10.

## DEC-0014 — Collaboration temps réel : Yjs + Hocuspocus derrière un port
- Date : 2026-12-16
- Statut : Remplacée par DEC-0041
- Ticket : #4
- Contexte : fonctionnalité F11 (édition simultanée, présence) ; spike validé le 2026-12-16 (deux clients, persistance).
- Décision : Yjs (CRDT) côté client et Hocuspocus (MIT, auto-hébergé) monté dans le processus Fastify (`/collab`). Le document Yjs n'est jamais exposé au domaine : le port `DiagramDocument` manipule des objets du domaine ; `RestDiagramDocument` implémente le même port en mode dégradé (niveau (a) de Q2). Détail : §2.5, §3.4.
- Alternatives écartées : Liveblocks (SaaS hors UE), Automerge, WebSocket maison « dernier écrit gagne ».
- Conséquences : principal risque de délai (échéance du 15/02/2027, §10) ; si F11 n'est pas démontrable fin janvier 2027, une nouvelle DEC livrera le niveau (a).

## DEC-0015 — Backend : monolithe modulaire Fastify ; microservices, broker, Elasticsearch, Go et Redis reportés
- Date : 2026-12-16
- Statut : Active
- Ticket : #4
- Contexte : exigence E5 ; le plan 2026 prévoyait microservices, orchestrateur, broker, Elasticsearch et un scrapper Go.
- Décision : un monolithe modulaire Fastify 5, API REST `/api/v1` validée par des contrats Zod partagés (`packages/contracts`), modules isolés (`identity`, `projects`, `diagrams`, `collaboration`, `validation`, `catalog`, `feedback`, `telemetry`, `privacy`, `admin`…). Pas de microservice, de broker, de Redis, de Go ni d'Elasticsearch en bêta ; les tâches planifiées passent par croner en processus, de façon idempotente. Détail : §2.6, §2.13.
- Alternatives écartées : Hono, NestJS, Next.js Route Handlers, Go (chi), tRPC.
- Conséquences : un seul déploiement ; réévaluation si la charge ou l'équipe est multipliée par 3, en cas de jobs longs ou multi-instances, ou à l'ouverture de F30. Le scrapper Icecat reste dans `ASIT-web-scrapper`.

## DEC-0016 — PostgreSQL 19 + Drizzle ORM, PGlite pour les tests et le dev
- Date : 2026-12-16
- Statut : Active
- Ticket : #4
- Contexte : exigence E4 (tests sous Windows sans Docker, le démon Docker n'étant pas garanti sur le runner) ; PostgreSQL est le choix historique de l'équipe.
- Décision : PostgreSQL 19 en production, Drizzle ORM (schéma en TypeScript, migrations SQL versionnées par `drizzle-kit generate`), PGlite (PostgreSQL 19 en WASM) pour les tests d'intégration et le dev local (`.data/dev-db`). Identifiants UUID v7 via le port `IdGenerator` ; autorisation dans les cas d'usage plutôt que Row Level Security. Un job CI optionnel rejoue les tests sur un vrai PostgreSQL 19. Détail : §2.7, §8.
- Alternatives écartées : Prisma 7 (PGlite non officiel), Kysely, SQLite côté serveur, Testcontainers.
- Conséquences : risque d'écart PGlite / serveur suivi au §10 ; une divergence constatée rend le job PostgreSQL obligatoire.

## DEC-0017 — Recherche catalogue avec PostgreSQL pg_trgm et plein texte
- Date : 2026-12-16
- Statut : Remplacée par DEC-0045
- Ticket : #4
- Contexte : le catalogue de la bêta est un jeu limité, saisi ou importé, daté et sourcé (F14, Q6), soit des milliers de lignes au plus.
- Décision : recherche par `pg_trgm` et plein texte `french` dans PostgreSQL, derrière le port `CatalogSearch`. Détail : §2.8.
- Alternatives écartées : Elasticsearch (JVM, second stockage, licence), Meilisearch.
- Conséquences : réévaluation au-delà de 100 000 références ou pour une recherche à facettes avancée (F30) ; le port permet de remplacer le moteur sans toucher aux cas d'usage.

## DEC-0018 — Authentification : Better Auth, sessions en base
- Date : 2026-12-16
- Statut : Remplacée par DEC-0040
- Ticket : #4
- Contexte : besoin d'un testeur identifiable (F19-F21) avec vérification d'email, réinitialisation et sessions révocables ; le plan 2026 prévoyait JWT 15 min / 7 j + bcrypt.
- Décision : Better Auth (auto-hébergé, dans le processus Fastify, adaptateur Drizzle) avec sessions en base : cookie httpOnly sur le web, jeton bearer chiffré par `safeStorage` sur le desktop ; hachage scrypt ; liens de confirmation signés à 7 jours. Encapsulé dans le module `identity`, aucun autre module ne l'importe. Détail : §2.11, §3.7.
- Alternatives écartées : sessions maison, Auth.js, Clerk/Supabase Auth (SaaS), Keycloak.
- Conséquences : bibliothèque jeune et très active, versions figées ; réévaluation en cas de faille ou de rupture majeure (§10) ; 2FA ajouté par plugin après la bêta.

## DEC-0019 — Monorepo pnpm + Turborepo, ESLint + Prettier, TypeScript 6.0
- Date : 2026-12-16
- Statut : Active
- Ticket : #4
- Contexte : les frontières d'architecture doivent être vérifiables mécaniquement ; typescript-eslint 8.76 exige TypeScript `>=4.8.4 <6.1.0`.
- Décision : pnpm workspaces (dépendances strictes, donc aucune dépendance fantôme) et Turborepo ; paquets internes consommés en source TypeScript (« just-in-time packages ») ; ESLint (flat config) + typescript-eslint + Prettier ; dependency-cruiser pour les frontières ; TypeScript 6.0 en mode `strict` + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`. Détail : §2.9, §5.
- Alternatives écartées : npm workspaces seuls, Nx, Biome, eslint-plugin-boundaries, TypeScript 7.
- Conséquences : passage à TypeScript 7 par une nouvelle DEC quand typescript-eslint le supportera.

## DEC-0020 — Tests : Vitest, Playwright (web et desktop), axe-core
- Date : 2026-12-16
- Statut : Active
- Ticket : #4
- Contexte : exigence E4 (tests sous Windows sans Docker) et règle « chaque ticket livre ses tests ».
- Décision : Vitest pour les unitaires, l'intégration et les view-models (environnement `node`) ; Testing Library + jsdom pour des tests de composants légers ; Playwright pour l'e2e web et desktop (`_electron`) avec les mêmes page objects ; `@axe-core/playwright` pour l'accessibilité ; PGlite pour la base. Détail : §2.10, §6.
- Alternatives écartées : Jest, Cypress, WebdriverIO + wdio-electron-service (repli documenté), Testcontainers, Vitest browser mode.
- Conséquences : l'API `_electron` de Playwright est expérimentale (risque suivi au §10, versions figées).

## DEC-0021 — Hébergement OVHcloud (France) et distribution desktop
- Date : 2026-12-16
- Statut : Remplacée par DEC-0042
- Ticket : #4
- Contexte : contradiction C09 / question Q3 sur le fournisseur d'hébergement ; contrainte RGPD d'un hébergement en France ; équipe qui connaît Docker Compose.
- Décision : un VPS OVHcloud en France exécute Docker Compose (Caddy pour TLS 1.3 et HSTS, une image applicative unique, PostgreSQL 19) ; sauvegarde quotidienne chiffrée vers OVHcloud Object Storage (rétention 8 semaines) ; domaine à acheter par l'équipe. Le desktop est distribué par GitHub Releases + electron-updater. Détail : §2.12, §8.
- Alternatives écartées : Clever Cloud, Scaleway Serverless Containers (WebSockets longues mal gérées).
- Conséquences : VPS unique (point de défaillance, RPO 24 h, RTO 4 h) ; DPA du fournisseur à signer avant la bêta ; le web reste le canal principal tant que l'installeur Windows n'est pas signé (ticket #9) ; le déploiement réel est un ticket du backlog (A5).

## DEC-0022 — Observabilité et télémétrie internes, retours bêta
- Date : 2026-12-16
- Statut : Remplacée par DEC-0043
- Ticket : #4
- Contexte : exigences officielles de la bêta : testeur identifiable, mesures d'usage nominatives (F20), retours intégrés (F19), export figé (F21), RGPD.
- Décision : logs pino JSON, sonde `GET /api/v1/health`, événements d'usage et erreurs client dans la table interne `usage_events` (schéma Zod fermé, envoi par lots, uniquement après acceptation de la charte), retours dans `feedback` (id `FB-<n>`), export figé par `pnpm --filter @asit/api beta:export` avec somme SHA-256. Aucun traceur ni SaaS d'erreurs tiers ; aucun contenu de schéma dans la télémétrie. Détail : §3.8, §3.9.
- Alternatives écartées : Sentry, PostHog ou autres outils SaaS.
- Conséquences : pas de bandeau cookies (seul un cookie technique de session) ; conservation : journaux 12 mois, comptes inactifs 24 mois ; registre des traitements à produire (ticket RGPD du backlog, A5).

## DEC-0023 — Import et export : bibliothèques et ordre de livraison
- Date : 2026-12-16
- Statut : Active
- Ticket : #4
- Contexte : fonctionnalités F03 (import CSV/XLSX), F15, F16 et F18 (exports) ; Q8 fixe la priorité des formats.
- Décision : CSV papaparse, XLSX read-excel-file (import) et write-excel-file (export), SVG/PNG par moteur maison (pur TS, PNG par rastérisation), PPTX pptxgenjs, PDF jsPDF + svg2pdf.js, JSON versionné. Toutes les conversions s'exécutent côté client, la sauvegarde passe par le port `FileSaver`. Ordre : XLSX + PNG/SVG, puis PPTX, puis PDF. Fichiers importés limités à 10 Mo, CSV et XLSX seulement, aucune exécution de formules. Détail : §2.14, §3.7.
- Alternatives écartées : exceljs et pdf-lib (peu maintenus), SheetJS npm (obsolète, failles connues), html-to-image.
- Conséquences : mêmes exports dans le navigateur et dans Electron ; licences toutes permissives (MIT).

## DEC-0024 — Objectifs de charge, mobile et hors-ligne
- Date : 2026-12-16
- Statut : Remplacée par DEC-0043
- Ticket : #4
- Contexte : question Q11 (volumes inconnus), Q10 (hors-ligne) et périmètre mobile ; besoin d'objectifs vérifiables.
- Décision : objectifs chiffrés pour la bêta (≥ 60 comptes, 20 utilisateurs simultanés dont 5 éditeurs sur un même schéma, 300 nœuds / 500 liens fluides, calculs du domaine sur 1 000 nœuds en moins de 50 ms, import de 1 000 lignes en moins de 3 s, recherche catalogue sous 50 ms au p95 sur 5 000 références, RPO 24 h / RTO 4 h). Mobile limité à la page de validation externe (F08). Pas de mode hors-ligne en bêta, l'architecture (ports `DiagramDocument`, `KeyValueStore`) le permet ensuite. Détail : §3.10, §9.
- Alternatives écartées : pas d'objectif chiffré ; application mobile complète ; hors-ligne en bêta.
- Conséquences : chaque objectif a une vérification (bench Vitest, scénario Playwright, test d'intégration) à planifier dans le backlog ; un échec de l'objectif des 300 nœuds déclenche l'étude d'un rendu canvas dans `ui-react` (§10).

## DEC-0025 — Autres questions d'A1 §9 : règles par défaut appliquées
- Date : 2026-12-16
- Statut : Active
- Ticket : #4
- Contexte : A1 a listé des questions ouvertes (Q1-Q19) sans réponse humaine disponible, le mode étant non interactif.
- Décision : les règles par défaut proposées par A1 sont appliquées pour toute question non tranchée par une DEC propre (Q1 est remplacée par le choix utilisateur, DEC-0009 ; Q2 niveau (a) conservé en mode dégradé, DEC-0014 ; Q3 → DEC-0021 ; Q6 catalogue limité et sourcé, DEC-0017 ; Q8 ordre des exports, DEC-0023 ; Q10 hors-ligne exclu, DEC-0024 ; Q11 objectifs, DEC-0024 ; Q19 aucune donnée nominative dans le dépôt public). Détail : `docs/analyse/01_ANALYSE_ASIT_DOCS.md` §9 et STACK_ET_ARCHITECTURE.md §9.
- Alternatives écartées : bloquer tant qu'un humain n'a pas répondu (contraire à l'autonomie des agents).
- Conséquences : un humain peut remplacer n'importe laquelle de ces règles par une nouvelle DEC ; les jeux de données fictifs (« Groupe Norvane ») restent la seule donnée du dépôt public.

## DEC-0026 — Commandes standard du dépôt
- Date : 2026-12-16
- Statut : Active
- Ticket : #4
- Contexte : les agents doivent lancer les mêmes commandes partout, sous Windows (git-bash, PowerShell) et sur le runner self-hosted, sans Docker.
- Décision : noms imposés à A4 (ticket #5) dans le `package.json` racine : `pnpm install`, `dev`, `dev:web`, `dev:api`, `dev:desktop`, `build`, `package:desktop`, `test`, `test:unit`, `test:int`, `test:coverage`, `test:e2e`, `test:e2e:web`, `test:e2e:desktop`, `lint`, `lint:arch`, `format`, `format:check`, `typecheck`, `check` (à lancer avant toute PR), `db:generate`, `db:migrate`, `db:seed`, `db:reset`. Détail : §7.
- Alternatives écartées : laisser A4 choisir les noms ; scripts spécifiques à chaque paquet sans point d'entrée commun.
- Conséquences : tant que le ticket #5 n'est pas livré, ces commandes n'existent pas ; `CLAUDE.md` les documente comme cibles.

## DEC-0027 — Outillage épinglé : Node 24.14.1, pnpm 12.29.0, catalogue de versions exactes
- Date : 2026-12-16
- Statut : Active
- Ticket : #5
- Contexte : l'environnement de dev doit être reproductible sur le poste, sur le runner et pour les agents ; DEC-0009 et DEC-0019 fixent Node 24 LTS, pnpm, Turborepo et TypeScript 6.0 sans figer les versions exactes.
- Décision : Node **24.14.1** (`.node-version`, version installée sur la machine), pnpm **12.29.0** (`packageManager` du `package.json` racine), TypeScript 6.0.3. Toutes les versions de bibliothèques sont **exactes**, déclarées une seule fois dans le `catalog:` de `pnpm-workspace.yaml` (les `package.json` écrivent `catalog:`) ; `pnpm-lock.yaml` est commité et la CI installe avec `--frozen-lockfile`. pnpm 12 bloque les scripts d'installation : seul `esbuild` est autorisé (`allowBuilds`), `electron-winstaller` et la permission « skills » de `tsdown` sont refusés ; le binaire Electron (plus de script d'installation dans Electron 45) est téléchargé par un `postinstall` de `apps/desktop`. Le délai de sécurité de pnpm sur les versions récentes (`minimumReleaseAge`) reste actif : pnpm a ajouté `turbo` à `minimumReleaseAgeExclude`. jsdom est en **29.1.1** (et non 31.x) car jsdom ≥ 30 exige Node ≥ 24.15 alors que le poste est en 24.14.1.
- Alternatives écartées : plages de versions (`^`) ; Corepack (exige un terminal administrateur) ; passer Node en 24.15+ uniquement pour jsdom ; happy-dom ; autoriser tous les scripts d'installation.
- Conséquences : monter une version = modifier une ligne du catalogue (et `.node-version` / `packageManager` pour les outils) dans une PR dédiée ; Dependabot (npm, GitHub Actions) propose les mises à jour chaque semaine ; relever Node en 24.15+ permettra de remonter jsdom.

## DEC-0028 — Squelette du monorepo : tranche verticale minimale et périmètre reporté
- Date : 2026-12-16
- Statut : Active
- Ticket : #5
- Contexte : le brief exige que chaque paquet de l'arborescence cible existe avec un module minimal et un test qui passe, les commandes standard (DEC-0026), et un contrôle prouvé des règles de dépendances (DEC-0010).
- Décision : les 14 paquets, `apps/api`, `apps/web`, `apps/desktop` et `e2e/` sont créés selon `STACK_ET_ARCHITECTURE.md` §5, avec une tranche verticale réelle plutôt que des fichiers vides : `Result` et `parseVisitCounter` (domain) → `RecordVisitUseCase` et ports `KeyValueStore`/`Clock`/`IdGenerator` (application) → `HomeViewModel` (presenters, codes seulement) → `HomePage` + textes français (ui-react) ; `ui-probe` rend les mêmes view-models en texte sans React. `apps/api` porte `GET /api/v1/health`, la configuration Zod et une base **PGlite** avec Drizzle (table technique `app_meta`, migration versionnée dans `apps/api/drizzle/`), ce qui implémente `db:generate|migrate|seed|reset` ; `DATABASE_URL` (PostgreSQL serveur) est refusé explicitement jusqu'au ticket de déploiement. `apps/desktop` charge le renderer par le protocole `app://asit` (traversée de chemin testée), avec `contextIsolation`, `sandbox`, CSP et un pont IPC `app:get-version` validé par Zod ; le preload ne dépend que de `contracts`. Les règles dependency-cruiser portent les noms de §4, plus `not-to-unresolvable` (un import non déclaré dans `package.json` échoue) ; `scripts/arch` (paquet `@asit/arch-tests`, absent de l'arborescence §5) prouve chaque règle sur des dépôts jetables : un import interdit y est détecté, un import autorisé ne l'est pas, et le dépôt réel est sans violation. Reportés aux tickets de fonctionnalité : Tailwind/shadcn/React Router/React Flow (UI), Better Auth, Hocuspocus/Yjs, elkjs, bibliothèques d'import/export (§2.14), fuses Electron, icônes, `electron-updater`. `no-orphans` reste un avertissement.
- Alternatives écartées : paquets vides sans logique (tests sans valeur) ; ajouter dès maintenant toutes les bibliothèques de la stack (dépendances mortes) ; tester les règles uniquement sur le dépôt réel (preuve vide tant qu'aucune violation n'existe).
- Conséquences : chaque ticket remplace ou étend ces modules minimaux (le « compteur de visites » est un support de démonstration, pas une fonctionnalité) ; l'API dev écrit sa base dans `apps/api/.data/dev-db` (ignoré par git) ; le bundle API (`tsdown`) laisse les dépendances npm externes, donc le déploiement installera `node_modules` de production.

## DEC-0029 — CI sur le runner self-hosted : job unique `ci`, forks exclus, desktop sans bureau
- Date : 2026-12-16
- Statut : Active
- Ticket : #5
- Contexte : le runner `asit-win` (R1, DEC-0005) est un service Windows en session 0 sous `NT AUTHORITY\NetworkService`, sans profil utilisateur ni bureau, sur un dépôt **public** : il ne doit jamais exécuter le code d'un fork ; le brief demande install, lint, typecheck, contrôle des dépendances, tests, e2e web, smoke desktop et build, des rapports en artefacts et une concurrence par branche.
- Décision : `.github/workflows/ci.yml`, déclenché sur `push` (main) et `pull_request`, `permissions: contents: read`, **un seul job `ci`** (un seul runner : plusieurs jobs ne feraient que réinstaller) dont chaque exécution sur `[self-hosted, asit]` est conditionnée par `github.event.pull_request.head.repo.full_name == github.repository || github.event_name == 'push'` ; jamais de `pull_request_target`. Étapes : `pnpm install --frozen-lockfile`, `format:check`, `lint` (ESLint + dependency-cruiser), `typecheck`, `test:coverage` (seuils §6.1), `build`, e2e web, e2e desktop, puis dépôt de l'artefact `test-reports` (JUnit, rapports HTML Playwright, couverture) même en cas d'échec. `concurrency` par branche avec annulation sur PR, jamais sur `main`. Node et pnpm viennent de `actions/setup-node` et `pnpm/action-setup` (rien dans le profil utilisateur) ; les navigateurs Playwright et le cache Electron sont placés dans `<workspace>/../.cache`. Le smoke desktop cache la fenêtre (`ASIT_HIDE_WINDOW=1`) pour fonctionner sans bureau. Les étapes `run` du runner utilisent `shell: cmd` : la politique d'exécution PowerShell du service interdit les scripts `.ps1` temporaires de GitHub Actions (constaté au premier run). L'approbation des contributeurs externes reste `all_external_contributors`. Un job `audit` séparé (`pnpm audit --prod`, ubuntu-latest) est visible mais non bloquant.
- Alternatives écartées : plusieurs jobs `ci` (réinstallations sur un runner unique) ; réinstaller le runner avec un compte utilisateur interactif (mot de passe à fournir) ; rendre `pnpm audit` bloquant (dépend du réseau et de la base d'avis) ; cache `actions/cache` des navigateurs.
- Conséquences : pour une PR de fork le check `ci` est « skipped » (un mainteneur repousse la branche dans le dépôt pour la valider) ; le runner exécute le code de toute branche du dépôt, ce qui suppose que les collaborateurs en écriture sont de confiance ; le test e2e desktop est le premier à casser si le runner passe sous un autre type de session.

## DEC-0030 — Règle « chaque ticket livre ses tests » (job `ticket-hygiene`)
- Date : 2026-12-16
- Statut : Active
- Ticket : #5
- Contexte : CLAUDE.md et `STACK_ET_ARCHITECTURE.md` §6.3 exigent qu'une PR qui modifie du code modifie aussi des tests, et que chaque PR soit liée à un ticket.
- Décision : `scripts/ci/check_ticket_hygiene.py` (Python comme les contrôles existants, donc sans `pnpm install` sur un runner ubuntu) et son test `test_check_ticket_hygiene.py`, appelés par `.github/workflows/ticket-hygiene.yml` (ubuntu-latest, `permissions` en lecture seule, corps de PR et labels passés par variables d'environnement). Échec si le corps (hors commentaires HTML du modèle) ne contient pas un mot-clé de fermeture suivi de `#<n>` (`Closes #12`), ou si des fichiers **source** sont modifiés sans fichier de **test**. Source : sous `apps/`, `packages/` ou `scripts/`, extensions `ts tsx js jsx mjs cjs py sql css html`, hors tests et hors fichiers `*.config.*` / `*.d.ts`. Test : `*.test.*`, `*.spec.*`, `*.bench.*`, `test_*.py`, `*_test.py`, dossiers `e2e/`, `test/`, `__tests__/`. Exception : label `no-tests-needed` **et** ligne `Justification : <15 caractères minimum>` dans la PR ; sans justification, l'exception est refusée. Les PR de Dependabot (sans ticket) sont exclues.
- Alternatives écartées : seuil de couverture différentielle (trop fragile) ; exemption par simple label ; script TypeScript (exigerait Node et pnpm sur le runner ubuntu).
- Conséquences : une PR de documentation, de CI ou de configuration passe sans test ; `packages/test-kit` compte comme du code (il doit être couvert par un test) ; le label `no-tests-needed` est créé dans le dépôt.

## DEC-0031 — Protection de la branche `main`
- Date : 2026-12-16
- Statut : Remplacée par DEC-0036
- Ticket : #5
- Contexte : le brief demande des checks requis (`ci`, `decision-journal`, `ticket-hygiene`), une PR obligatoire, pas de force-push, et un contournement possible par l'administrateur ; les agents mergent eux-mêmes en squash.
- Décision : protection de `main` par l'API : checks requis `ci`, `decision-journal`, `ticket-hygiene` (non « strict » : une branche n'a pas à être à jour pour merger, afin d'éviter les rebases en chaîne entre agents), PR obligatoire avec **0 approbation** requise (les agents travaillent seuls), historique linéaire, force-push et suppression interdits, conversations non bloquantes, `enforce_admins: false` pour que l'administrateur garde le contournement. La sortie de `GET /branches/main/protection` est conservée dans le statut A4.
- Alternatives écartées : 1 approbation obligatoire (bloque l'autonomie des agents) ; branche à jour obligatoire ; `enforce_admins: true`.
- Conséquences : un check « skipped » (PR de fork) satisfait la règle côté GitHub : la revue d'une PR externe reste humaine ; renommer un job requis (`ci`, `decision-journal`, `ticket-hygiene`) exige de mettre à jour la protection dans la même opération.

## DEC-0032 — CD minimale : artefacts de workflow, image Docker reportée
- Date : 2026-12-16
- Statut : Active
- Ticket : #5
- Contexte : le brief demande, sur push `main`, des artefacts web et desktop publiés sans déploiement réel ; l'hébergement est tranché (DEC-0021 : VPS OVHcloud, Docker Compose) mais aucun démon Docker n'est disponible sur la machine ni sur le runner (spike A3), donc un Dockerfile ne peut pas y être vérifié.
- Décision : `.github/workflows/cd.yml` (push sur `main`, runner `[self-hosted, asit]`, permissions en lecture) construit puis publie trois artefacts conservés 14 jours : `web-dist-<sha>` (fichiers statiques), `api-bundle-<sha>` (bundle `tsdown`, migrations SQL, `package.json`) et `desktop-win-x64-<sha>` (installeur NSIS non signé, la signature relevant du ticket #9). Le Dockerfile, le `docker-compose.beta.yml` et le Caddyfile de §8 ne sont pas livrés ici faute de moyen de les vérifier : ticket de suite : #12 (lié au #5). L'AppImage Linux (job ubuntu) est également reportée.
- Alternatives écartées : écrire un Dockerfile non vérifié ; ajouter un runner Linux ou WSL au runner ; publier directement sur GitHub Releases (réservé au futur ticket de distribution).
- Conséquences : aucune image n'est publiée tant que le ticket Docker n'est pas fait ; un testeur peut récupérer l'installeur Windows depuis les artefacts d'un run (non signé : avertissement SmartScreen, DEC-0021).

## DEC-0033 — Jalons de la bêta : M1 à M5
- Date : 2026-12-16
- Statut : Remplacée par DEC-0046
- Ticket : #6
- Contexte : le brief A5 demande des milestones GitHub datés, cohérents avec le calendrier de la Track (A1 §2.2 et §8) : version testable visée au 15/02/2027 (Q5), confirmation écrite du 15 au 26/02, début du bêta-test le 01/03, maquettes v2 (28/02) et v3 (30/04), clôture de la collecte au plus tard le 11/05 ; DEC-0014 exige que F11 soit démontrable fin janvier.
- Décision : cinq jalons, chacun avec une date d'échéance : **M1 Fondations** (2027-01-10, socle, design system, comptes, projets), **M2 Cœur fonctionnel** (2027-02-01, import, éditeur, complétude, collaboration, versions, différences, catalogue, premiers exports, environnement bêta déployé), **M3 Bêta interne** (2027-02-15, parcours S1 complet prouvé par l'e2e US-081, base de la confirmation écrite), **M4 Bêta-test** (2027-03-01, ouverture : sécurité, charge, restauration, guide testeur, desktop publié), **M5 Bêta en cours** (2027-05-11, reports des maquettes v2/v3, souhaitables P2, export figé de clôture). Détail : `docs/backlog/BACKLOG_BETA.md` §2.
- Alternatives écartées : quatre jalons s'arrêtant au 01/03 (le travail pendant la bêta, maquettes v2/v3 et clôture, n'aurait pas de jalon) ; un jalon par sprint de deux ou trois semaines (le calendrier de la Track est plus parlant pour l'équipe et les évaluateurs) ; viser le 26/02 pour la version testable (aucune marge avant le 01/03).
- Conséquences : M2 porte 99 points sur trois semaines et suppose au moins trois agents en parallèle ; si M2 glisse, ses P1 passent en M3 avant tout P0. Une story ne peut pas dépendre d'une story d'un jalon plus tardif (vérifié par `validate_backlog.py`). A7 crée les milestones GitHub avec ces titres et dates.

## DEC-0034 — Périmètre de la bêta : couverture des F-ids et reports
- Date : 2026-12-16
- Statut : Remplacée par DEC-0047
- Ticket : #6
- Contexte : A1 §3 classe F01-F30 en « Indispensable », « Souhaitable » et « Après bêta » ; le brief A5 exige que chaque indispensable soit couvert, que chaque souhaitable soit couvert ou explicitement reporté, et que le transverse d'une bêta réelle soit planifié.
- Décision : (1) les 19 F-ids indispensables (F01-F07, F09-F11, F13, F15-F17, F19-F22, F25) sont couverts par au moins une story P0 ; (2) les 6 souhaitables sont **couverts** : F08 lien sans compte (US-054, US-055, P1, M4), F12 commentaires (US-046, US-047, P2, M5), F14 jeu de références daté et sourcé (US-064 à US-066, **P0** car la liste des composants F13 en dépend), F18 export JSON/CSV (US-077, P2), F23 rôles (US-021, P1), F24 notifications (relance email US-053 P1, liste dans la coquille US-056 P2) ; (3) **reportés après la bêta** : F26 scan réseau, F27 catalogue client, F28 recherche globale Ctrl K, F29 audit/SSO/API publique, F30 scraping et Elasticsearch ; (4) **reports partiels** : « Envoyer au chef de projet » (F15 ; l'utilisateur transmet l'XLSX lui-même, un envoi serveur imposerait le stockage de fichiers), centre de notifications complet (F24), 2FA (DEC-0018), macOS (DEC-0011), hors-ligne (DEC-0024), connecteurs ServiceNow/iTop/GLPI (Q7), import d'un schéma JSON, restauration d'une version antérieure (une cible se crée depuis n'importe quelle version) ; (5) export PDF en P2 (M5) et PPTX en P1 (M4), conformément à l'ordre de DEC-0023 ; (6) transverse planifié : 21 épics, dont design system (EP02), RGPD et pages légales (EP16), retours et télémétrie consentie (EP14), testeurs (EP15), desktop avec mise à jour automatique retenue (EP17, electron-updater de DEC-0021), déploiement, sauvegardes et supervision (EP18), sécurité, charge et accessibilité (EP19), documentation testeurs (EP20), itérations de maquette (EP21).
- Alternatives écartées : reporter F08 (la page mobile E04m est la seule exigence mobile de la Track, G p. 9) ; reporter F14 (sans prix, l'étape 6 du parcours est vide) ; reporter tout F24 (la relance est une étape de E04) ; livrer le PDF avant la bêta (coût élevé, ordre de DEC-0023).
- Conséquences : `features` de `BACKLOG_BETA.yaml` porte la priorité A1 de chaque F-id et `deferred_by: DEC-0034` pour les reports ; le validateur refuse un F-id « après bêta » couvert par une story (il faut d'abord une nouvelle DEC). Liste des reports : `docs/backlog/BACKLOG_BETA.md` §9.

## DEC-0035 — Format du backlog et contrôle `validate_backlog.py`
- Date : 2026-12-16
- Statut : Remplacée par DEC-0048
- Ticket : #6
- Contexte : A6 (en parallèle, par lots) détaille les stories et A7 les crée sur GitHub de façon idempotente ; il faut un format unique, stable et vérifiable mécaniquement.
- Décision : `docs/backlog/BACKLOG_BETA.yaml` est la source de vérité (sections `milestones`, `features`, `epics`, `retired`, `stories`) ; clés stables `US-NNN`, `EPNN`, `MN`, `FNN`, jamais renumérotées ni réutilisées (une clé abandonnée va dans `retired`) ; tailles XS/S/M seulement ; champs facultatifs `areas` (labels `area:*` de DEC-0008) et `issue` (ticket déjà existant, ex. US-111 → #12) ; `detail` vaut `todo`, un texte, un objet ou un chemin `docs/backlog/...md` existant (forme recommandée pour A6 : `docs/backlog/details/US-NNN.md`, une ligne modifiée par story dans le YAML). `scripts/backlog/validate_backlog.py` (stdlib + PyYAML 6.0.3, épinglé dans `requirements-dev.txt`) vérifie : format et unicité des clés, clés YAML dupliquées, références (épic, jalon, F-id, dépendances, fichier de détail), absence de cycle, jalons datés et croissants, une dépendance jamais planifiée plus tard ni de priorité plus basse, features d'une story incluses dans celles de son épic et features d'un épic couvertes, couverture des F-ids indispensables, souhaitables couverts ou reportés, F-ids « après bêta » reportés par une DEC ; `--summary` produit la répartition, les chemins critiques par jalon (points XS=1, S=2, M=3) et la couverture. Tests : `scripts/backlog/test_validate_backlog.py` (unittest, 41 cas dont la validation du vrai fichier). CI : workflow `.github/workflows/backlog.yml` (job `backlog`, ubuntu-latest, sans filtre de chemins) ; Dependabot surveille l'écosystème pip.
- Alternatives écartées : un fichier par story (difficile à valider globalement, A7 doit tout relire) ; JSON (pas de commentaires, moins lisible) ; parseur YAML maison en stdlib (fragile) ; validateur en TypeScript (exigerait pnpm sur le runner ubuntu, comme pour DEC-0030) ; filtre de chemins sur le workflow (incompatible avec un check requis, qui resterait en attente).
- Conséquences : toute PR qui modifie le backlog doit passer le validateur ; un développeur qui lance les contrôles Python installe `requirements-dev.txt` (`docs/DEV_SETUP.md`). Les règles de priorité et de jalon le long des dépendances peuvent obliger A6 à remonter la priorité d'une dépendance : c'est voulu (une story P0 ne doit pas attendre un P1).

## DEC-0036 — Protection de `main` : quatre checks requis dont `backlog`
- Date : 2026-12-16
- Statut : Active
- Ticket : #6
- Contexte : DEC-0031 fixe la protection de `main` avec trois checks requis (`ci`, `decision-journal`, `ticket-hygiene`) ; le backlog devient un fichier partagé modifié par A6 et A7 en parallèle, dont la validité doit être garantie au merge.
- Décision : la protection de DEC-0031 est reprise à l'identique (PR obligatoire, 0 approbation, checks non « strict », historique linéaire, force-push et suppression interdits, conversations non bloquantes, `enforce_admins: false`), avec un **quatrième check requis : `backlog`** (DEC-0035). Le check est ajouté à la protection juste après le merge de la PR du ticket #6, pour ne bloquer aucune PR ouverte avant que le workflow existe sur `main`.
- Alternatives écartées : check `backlog` facultatif (A6/A7 pourraient merger un backlog invalide) ; ajouter la validation au job `ci` (runner Windows, Python et PyYAML non garantis dans son environnement) ou au job `decision-journal` (mélange deux contrôles sans rapport).
- Conséquences : `CLAUDE.md` (section CI) mentionne quatre checks requis ; renommer le job `backlog` exige de mettre à jour la protection dans la même opération.

## DEC-0037 — Signature de l'installeur Windows : story US-107
- Date : 2026-12-16
- Statut : Remplacée par DEC-0042
- Ticket : #6
- Contexte : DEC-0011, DEC-0021 et DEC-0032 renvoient la signature de code Windows au « ticket #9 » ; or `#9` du dépôt est une PR de test fermée (« test: duplicate decision id (do not merge) ») : aucun ticket de signature n'existe.
- Décision : la signature de l'installeur Windows est planifiée par la story **US-107** (EP17, P1, M4), après la publication sur GitHub Releases (US-106) ; les renvois au « ticket #9 » des décisions précédentes se lisent comme des renvois à US-107 (et à l'issue que A7 créera pour elle).
- Alternatives écartées : créer dès maintenant une issue hors backlog (le brief A5 interdit de créer d'autres issues que la sienne ; A7 crée toutes les issues du backlog) ; laisser le renvoi erroné.
- Conséquences : tant que US-107 n'est pas livrée, l'installeur reste non signé et le web reste le canal principal des testeurs (DEC-0021) ; la story nécessite un certificat de signature, donc une action humaine (achat) à prévoir avant M4.

## DEC-0038 — Types de schémas et normes retenues
- Date : 2026-12-17
- Statut : Active, précisée par DEC-0067
- Ticket : #17
- Contexte : les stories de l'éditeur (F04, F05, F06, F10) supposent de savoir quels schémas ASIT dessine et selon quelle notation. Recherche web : guide ANSSI de cartographie du SI (2018), ArchiMate 3.x, modèle C4, conventions de schémas réseau (PDF ANSSI et texte complet ArchiMate 3.2 non ouverts, voir `docs/produit/NORMES_ET_DESIGNER.md` §6).
- Décision : (1) deux vues sur un seul modèle : **réseau** (infrastructure logique : sites, VLAN/sous-réseaux, DMZ, cloud ; le physique n'est pas dessiné en bêta) et **fonctionnel** (applications, middleware, bases, services cloud, flux) ; existant et cible sont des versions, pas des types ; (2) la vue réseau s'inspire de l'ANSSI « infrastructure logique » et du vocabulaire ArchiMate Technology, la vue fonctionnelle du niveau « conteneurs » de C4 et de l'ANSSI « applicative » ; ASIT ne revendique pas de conformité formelle, il l'indique dans la légende ; (3) tout schéma affiche titre, version, date, auteur et légende, et n'utilise jamais la couleur seule ; (4) un lien « héberge » relie un nœud réseau à une application (pivot des vues) ; (5) le MVP du designer est défini en §5 du document, le reste y est classé « important » ou « plus tard ».
- Alternatives écartées : ArchiMate complet (trop de types pour la bêta) ; UML complet ; TOGAF (méthode, pas notation) ; vue physique (câblage) ; un schéma unique mêlant réseau et applicatif (déconseillé par les guides réseau).
- Conséquences : les stories de l'éditeur reprennent les types de nœuds et attributs du §3 ; la légende et les métadonnées de l'export PNG/SVG sont des exigences de l'export ; la classification « indispensable démo » du §4 est une recommandation non sourcée sur les outils concurrents (expérience générale), à confirmer par les testeurs.

## DEC-0039 — Recadrage : projet étudiant, sans budget, local, faire simple
- Date : 2026-12-17
- Statut : Remplacée par DEC-0060
- Ticket : #19
- Contexte : consigne de l'utilisateur du 2026-12-17, qui prime sur les décisions antérieures. ASIT est un projet étudiant EPITECH sans aucun budget, développé par des agents IA. Une démo doit être montrable le 2026-12-18 à 12:00. Les décisions de la phase « bêta-test » (hébergement OVHcloud, comptes, temps réel, télémétrie, catalogue…) supposaient des moyens et un calendrier qui n'existent pas.
- Décision : le périmètre est **un designer de schémas d'architecture (vues réseau et fonctionnelle, `docs/produit/NORMES_ET_DESIGNER.md`) qui tourne en local** (`localhost`, éventuellement plus tard sur une VM fournie par l'école). Interdits aux agents, sauf décision humaine explicite : service payant ou externe (hébergeur, domaine, certificat, email, SaaS), déploiement réel, comptes et authentification, infrastructure non demandée. Mot d'ordre : faire simple ; en cas de doute entre deux solutions, la plus courte à démontrer. Les décisions techniques antérieures qui ne contredisent pas ce cadre restent actives.
- Alternatives écartées : maintenir le périmètre bêta en réduisant seulement le calendrier ; exiger une validation humaine de chaque simplification (contraire à l'autonomie des agents et à l'échéance du 18/12).
- Conséquences : DEC-0040 à DEC-0049 listent ce qui est remplacé ou reporté ; `CLAUDE.md` porte l'encadré « Périmètre » ; le backlog bêta est archivé (`docs/backlog/archive-beta/`) et remplacé par `docs/backlog/BACKLOG_MVP.yaml`.

## DEC-0040 — Utilisateur local unique, pas d'authentification
- Date : 2026-12-17
- Statut : Remplacée par DEC-0060
- Ticket : #19
- Contexte : Better Auth (DEC-0018) servait à identifier des testeurs sur un serveur partagé ; en local, personne d'autre n'utilise l'instance.
- Décision : aucun compte, aucune connexion, aucune session, aucun envoi d'email. L'application est mono-utilisateur ; l'auteur affiché dans le cartouche d'un schéma est un champ texte libre du projet. Better Auth et le module `identity` ne sont pas installés. Si des comptes deviennent nécessaires (VM de l'école partagée), une nouvelle DEC les introduira.
- Alternatives écartées : garder Better Auth avec un compte « local » pré-créé (dépendance et écrans inutiles pour la démo) ; session factice côté client (complexité sans valeur).
- Conséquences : `docs/architecture/STACK_ET_ARCHITECTURE.md` §2.11 et §3.7 (partie sessions) sont sans objet pour le MVP ; les rôles et invitations (F02, F23) sont hors MVP.

## DEC-0041 — Pas de temps réel : Yjs et Hocuspocus abandonnés pour le MVP
- Date : 2026-12-17
- Statut : Remplacée par DEC-0060
- Ticket : #19
- Contexte : la collaboration simultanée (DEC-0014) était le principal risque de délai de la bêta ; un utilisateur local unique n'en a pas besoin.
- Décision : un schéma est édité par une seule personne à la fois, sans présence ni curseurs. Yjs et Hocuspocus ne sont pas installés pour le MVP. L'annuler/refaire s'appuie sur un historique local de commandes dans le view-model de l'éditeur. Le port `DiagramDocument` n'est pas créé ; le paquet `diagram-sync` reste un squelette.
- Alternatives écartées : garder Yjs seul comme moteur d'annulation (dépendance lourde pour un bénéfice nul en mono-utilisateur).
- Conséquences : la collaboration, si elle revient, fera l'objet d'une nouvelle DEC ; le modèle de schéma reste sérialisable en JSON versionné, ce qui laisse la porte ouverte.

## DEC-0042 — Exécution locale : ni hébergement, ni déploiement, ni signature, ni mises à jour
- Date : 2026-12-17
- Statut : Remplacée par DEC-0060
- Ticket : #19
- Contexte : DEC-0021 prévoyait un VPS OVHcloud, un domaine, des sauvegardes sur Object Storage et une distribution desktop avec mises à jour ; DEC-0037 planifiait la signature de l'installeur Windows (un achat). Rien de cela n'est finançable.
- Décision : l'application tourne en local : `pnpm dev` (navigateur, `http://127.0.0.1:5173`) et, en option, `pnpm dev:desktop`. Aucun VPS, domaine, certificat, Docker de production, sauvegarde distante, GitHub Releases ni `electron-updater` ; l'installeur Windows reste non signé et n'est pas distribué (le workflow `cd.yml` ne publie que des artefacts de workflow, il ne déploie rien). Le ticket #12 (Docker, Compose, Caddy) est fermé « not planned ». Une VM fournie par l'école pourra héberger l'application plus tard, sur décision humaine.
- Alternatives écartées : héberger gratuitement chez un tiers (limites, comptes, données hors de contrôle) ; supprimer `cd.yml` (sans coût, il documente le chemin de build).
- Conséquences : les sections §2.12 et §8 de `STACK_ET_ARCHITECTURE.md` (hébergement, Caddy, sauvegardes) sont sans objet ; la signature de code n'est plus planifiée.

## DEC-0043 — Hors MVP : télémétrie, retours bêta, gestion des testeurs, RGPD outillé, objectifs de charge
- Date : 2026-12-17
- Statut : Active
- Ticket : #19
- Contexte : DEC-0022 (usage_events, feedback, export figé) et DEC-0024 (60 comptes, 20 utilisateurs simultanés, 300 nœuds, RPO/RTO) répondaient aux exigences d'une bêta avec des testeurs externes.
- Décision : aucun recueil de mesures d'usage, aucun formulaire de retours, aucune gestion des testeurs, aucun outillage RGPD (registre, droits en self-service, pages légales) ni objectif de charge ou de reprise n'est développé. L'application ne collecte aucune donnée personnelle (stockage local au navigateur, rien n'est envoyé) ; les logs restent ceux du serveur de développement. Seul subsiste l'objectif de fluidité du canevas sur un schéma d'une vingtaine de nœuds (démo).
- Alternatives écartées : garder une télémétrie minimale locale (aucun lecteur) ; conserver les objectifs de charge comme garde-fous (aucun moyen de les mesurer en un jour).
- Conséquences : les modules `telemetry`, `feedback`, `privacy` et `admin` du §3.5 de `STACK_ET_ARCHITECTURE.md` ne sont pas créés ; mobile exclu ; le mode hors-ligne n'est pas un objectif distinct (le stockage local fonctionne sans réseau par construction).

## DEC-0044 — Persistance du MVP : stockage du navigateur derrière un port, serveur non requis
- Date : 2026-12-17
- Statut : Active
- Ticket : #19
- Contexte : la démo exige « sauvegarder puis rouvrir un schéma ». Le squelette contient une API Fastify + PGlite (DEC-0015, DEC-0016) mais aucune route métier ; écrire l'API de schémas, ses contrats Zod, ses migrations et le client HTTP doublerait le travail pour un utilisateur unique.
- Décision : les projets sont enregistrés par le port `ProjectRepository` (paquet `application`), adaptateur `KeyValueProjectRepository` dans `client-infra`, bâti sur le port `KeyValueStore` que `platform-web` (localStorage) et `platform-desktop` fournissent déjà, au format JSON versionné validé par le domaine. `pnpm dev` ne lance que le serveur Vite : l'API n'est pas démarrée. Fastify, PGlite et Drizzle restent dans le dépôt, inchangés et testés, pour la suite (persistance serveur, VM de l'école) ; DEC-0015 et DEC-0016 restent actives.
- Alternatives écartées : persistance par l'API + PGlite dès le MVP (deux processus à lancer, CRUD à écrire) ; IndexedDB (API asynchrone plus lourde sans besoin pour quelques schémas de petite taille) ; fichiers JSON ouverts/enregistrés par l'utilisateur (dialogues différents web et desktop).
- Conséquences : les données vivent dans le navigateur (≈ 5 Mo, par origine et par navigateur) : un export/import JSON est prévu en suite ; changer d'adaptateur ne touche ni le domaine ni les view-models.

## DEC-0045 — Catalogue, prix et liste des composants hors MVP
- Date : 2026-12-17
- Statut : Remplacée par DEC-0060
- Ticket : #19
- Contexte : DEC-0017 (recherche catalogue pg_trgm) et F13/F14 supposaient un jeu de références sourcé et daté. `docs/produit/NORMES_ET_DESIGNER.md` §5 ne place ni catalogue ni prix dans le MVP du designer.
- Décision : aucun catalogue de matériel, aucun prix, aucune liste des composants ni budget dans le MVP. Les types de nœuds sont ceux du vocabulaire de la DEC-0038 ; un nœud peut porter un champ texte « modèle » libre. Le catalogue (et PostgreSQL `pg_trgm`) reviendra par une nouvelle DEC après la démo.
- Alternatives écartées : mini-catalogue figé de quelques références (travail de saisie et sources à citer, aucun bénéfice démontrable demain).
- Conséquences : le scrapper `ASIT-web-scrapper` reste hors périmètre ; `area:catalog` n'est plus utilisé.

## DEC-0046 — Jalons : « Démo 18/12 » puis « Suite »
- Date : 2026-12-17
- Statut : Active
- Ticket : #19
- Contexte : les jalons M1 à M5 de DEC-0033 étaient datés de janvier à mai 2027 pour une bêta ; le besoin est une démo le 2026-12-18 à 12:00.
- Décision : deux jalons : **Démo 18/12** (clé `M1`, échéance 2026-12-18) pour les stories P0 (indispensables à la démo) et P1 (si le temps le permet), **Suite** (clé `M2`, échéance 2027-01-31, date indicative non engageante) pour les P2. Les milestones GitHub portent les mêmes titres.
- Alternatives écartées : conserver M1-M5 décalés ; un jalon par priorité (P1 n'est pas un livrable à part).
- Conséquences : `validate_backlog.py` impose toujours qu'une dépendance ne soit ni d'un jalon plus tardif ni d'une priorité plus basse.

## DEC-0047 — Périmètre du MVP : le designer de schémas, deux vues, une démo
- Date : 2026-12-17
- Statut : Remplacée par DEC-0060
- Ticket : #19
- Contexte : DEC-0034 couvrait 19 fonctionnalités indispensables de la bêta (F01-F25). Le recadrage (DEC-0039) et `docs/produit/NORMES_ET_DESIGNER.md` §5 définissent le plus petit ensemble défendable devant un comité.
- Décision : le MVP couvre uniquement : deux vues sur un modèle (réseau, fonctionnelle), les 8 types de nœuds réseau et les 5 types fonctionnels, les zones (site, sous-réseau/VLAN, DMZ, cloud ; domaine fonctionnel), les liens à protocole et sens, palette, propriétés, zoom + mini-carte + grille, annuler/refaire, lien « héberge » entre un serveur et une application, enregistrement et réouverture locaux, projet d'exemple fictif chargeable en un clic, export PNG/SVG avec cartouche (titre, version, date, auteur) et légende. Modélisation : le « groupe fonctionnel » de la vue fonctionnelle (NORMES §3.2) est une zone de type `domain` (un conteneur), les nœuds fonctionnels sont donc au nombre de 5 ; les zones sont dessinées comme des rectangles de fond et les nœuds ont des coordonnées absolues (rattachement à une zone par la géométrie, pas de nœuds parents React Flow). Les fonctionnalités F01 à F30 de la bêta ne sont plus suivies : les reprises éventuelles passent par de nouvelles stories. La disposition automatique elkjs est une story P1 (si le temps le permet). En suite (P2 ou non planifié) : exécution dans Electron, import CSV/XLSX, exports XLSX/PPTX/PDF/JSON, différences existant/cible, alignement et raccourcis étendus.
- Alternatives écartées : garder la validation par équipes et les versions (sans utilisateurs multiples, aucun sens pour la démo) ; ajouter l'import CSV à la démo (aucun fichier source fourni, valeur non démontrable).
- Conséquences : un seul modèle de projet : `Project { meta, network, functional, hosting[] }` (détaillé en MVP-001) ; DEC-0023 reste valable pour l'ordre des formats d'export de la suite.

## DEC-0048 — Format du backlog MVP et validateur
- Date : 2026-12-17
- Statut : Active
- Ticket : #19
- Contexte : DEC-0035 imposait un YAML avec fonctionnalités F-ids, 21 épics et stories `US-NNN` en nombre illimité ; il n'y a plus de F-ids suivis et le volume est de 10 à 15 stories.
- Décision : `docs/backlog/BACKLOG_MVP.yaml` (sections `milestones`, `epics`, `stories`, plus `retired` facultatif) est la source de vérité ; clés `MVP-NNN`, `EPNN`, `MN`, jamais réutilisées ; chaque story a un fichier `docs/backlog/stories/MVP-NNN.md` (champ `detail` = ce chemin) et chaque fichier de ce dossier a sa story. Tailles XS/S/M, priorités P0/P1/P2, label GitHub `prio:P0|P1|P2` (créés par le ticket #19) en plus de `type:story` et des `area:*`. `scripts/backlog/validate_backlog.py` valide unicité, format, références, absence de cycle, cohérence jalon/priorité des dépendances, un fichier par story ; le job CI `backlog` (DEC-0036, toujours requis) l'exécute sur le MVP. La correspondance story → issue est dans `docs/backlog/ISSUES_MAP.json`.
- Alternatives écartées : supprimer le validateur (il protège toujours les dépendances et le parallélisme) ; un backlog uniquement dans les issues GitHub (pas relisible en une fois par un agent).
- Conséquences : l'ancien format reste lisible dans `docs/backlog/archive-beta/` mais n'est plus validé.

## DEC-0049 — Interface du MVP : React + Vite, sans shadcn/ui ni React Router, CSS simple
- Date : 2026-12-17
- Statut : Active
- Ticket : #19
- Contexte : DEC-0012 prévoyait Tailwind CSS 4, shadcn/ui et React Router ; installer et configurer ces trois briques, puis les habiller de la charte, n'apporte rien à un éditeur de schéma à deux écrans livré en un jour.
- Décision : le MVP garde React 19 + Vite et la règle d'or (view-models headless dans `presenters`, textes français dans `ui-react`, jetons dans `design-tokens`), et abandonne pour l'instant shadcn/ui, Tailwind et React Router : feuilles CSS simples dans `ui-react` alimentées par des variables CSS issues de `design-tokens` ; la navigation entre l'écran des projets et l'éditeur est un état du view-model de l'application (`AppViewModel`), pas des URL. React Flow (`@xyflow/react`) et elkjs restent le choix du canevas (DEC-0013). Ajouter une dépendance reste soumis à `catalog:` (DEC-0027).
- Alternatives écartées : garder shadcn/ui seul pour les boutons et champs (CLI et copie de composants, peu de gain) ; Tailwind seul (configuration Vite et jetons à ré-exprimer).
- Conséquences : accessibilité clavier et contraste à tenir à la main (contrôle axe de l'e2e) ; Tailwind/shadcn/Router pourront être adoptés plus tard par une nouvelle DEC sans toucher aux view-models.

## DEC-0050 — Centre des nœuds et limites des zones
- Date : 2026-12-17
- Statut : Active
- Ticket : MVP-005
- Contexte : le modèle ne fixe pas de dimensions aux nœuds. Deux zones peuvent avoir des rectangles identiques.
- Décision : `position` désigne le centre absolu du nœud. Les bords sont inclus. Le parent est le plus petit rectangle contenant toute la zone et de surface strictement supérieure.
- Alternatives écartées : déduire le centre des dimensions du rendu ; rattacher deux rectangles identiques l'un à l'autre.
- Conséquences : le rendu doit respecter cet ancrage. Les zones de même surface restent dans l'ordre du schéma sans créer de cycle.

## DEC-0051 — Vérifier dev avant chaque ticket
- Date : 2026-12-17
- Statut : Active
- Ticket : MVP-007
- Contexte : après la PR #39, dev local comptait deux commits supplémentaires sans différence de contenu.
- Décision : après récupération du distant, vérifier que dev et origin/dev désignent le même commit et partir de cette base pour tout nouveau ticket.
- Alternatives écartées : se fier au seul résultat du pull ; réinitialiser automatiquement une branche en avance.
- Conséquences : les agents interrompent le démarrage en cas de divergence et préservent les travaux locaux.

## DEC-0052 — Enregistrement des projets : date, enregistrement automatique et entrées illisibles
- Date : 2026-12-17
- Statut : Active
- Ticket : MVP-008
- Contexte : l'écran des projets et l'éditeur doivent être reliés au stockage local (DEC-0044) sans perte de travail, avec une date de projet égale au jour de l'enregistrement et une entrée de stockage corrompue qui ne bloque pas l'écran.
- Décision : `SaveProjectUseCase` date le projet (`meta.date`) du jour donné par `Clock` et renvoie la version enregistrée. L'éditeur planifie un enregistrement après chaque commande validée via un `Scheduler` injecté (port de `presenters`) ; une rafale de commandes n'en produit qu'un, les enregistrements sont séquentiels et le retour aux projets enregistre ce qui reste en attente. Les racines de composition fixent le délai (400 ms, `setTimeout`). Au chargement de la liste, chaque projet est relu : une entrée illisible reste listée (marquée « Illisible », non ouvrable, supprimable) et un message la signale. La confirmation de suppression est la boîte native `confirm` du navigateur.
- Alternatives écartées : dater le projet dans le view-model (cas d'usage plus juste, une seule source) ; masquer l'entrée illisible (impossible alors de la supprimer) ; détecter la corruption seulement à l'ouverture (le critère demande un signalement au chargement) ; boîte de confirmation maison (plus de code pour la démo).
- Conséquences : le chargement lit tous les projets (acceptable pour un stockage local de quelques schémas) ; une modification faite moins de 400 ms avant la fermeture de l'onglet peut être perdue ; `EditorViewModel` exige `saveProject` et `scheduler`.

## DEC-0053 — Resynchroniser la branche de ticket avec dev avant de la terminer
- Date : 2026-12-17
- Statut : Active
- Ticket : MVP-008
- Contexte : MVP-008 est parti d'un `dev` à jour (DEC-0051), mais MVP-007 (#40) a été fusionné pendant le travail. Résultat : deux conflits (deux `DEC-0051` dans le journal, `editor-screen.tsx` modifié des deux côtés) et deux conflits sémantiques invisibles pour git (un e2e et un test de MVP-007 utilisaient le bouton « Nouveau schéma » et l'ancienne signature d'`AppViewModel`, retirés par MVP-008). La vérification de DEC-0051 ne couvre que le début du ticket.
- Décision : avant de terminer un ticket ou d'ouvrir sa PR, lancer `pnpm sync:check` (`git fetch origin dev` puis `git merge-base --is-ancestor origin/dev HEAD`). S'il échoue : fusionner `origin/dev` dans la branche, résoudre, renuméroter ses propres décisions, rechercher les usages des éléments modifiés dans le code arrivé de `dev`, relancer `pnpm check` et les e2e, puis recommencer le contrôle.
- Alternatives écartées : rebaser (réécrit une branche peut-être déjà poussée) ; compter sur la seule option GitHub « branche à jour obligatoire » (détection tardive, après l'ouverture de la PR, et aveugle aux conflits sémantiques).
- Conséquences : une étape de plus en fin de ticket (`CLAUDE.md`, étape 8) ; les tickets menés en parallèle se réconcilient avant la revue, pas au moment du merge.

## DEC-0054 — Moteur SVG des exports : encombrement des nœuds, textes et dépendances
- Date : 2026-12-17
- Statut : Active
- Ticket : MVP-009
- Contexte : le rendu SVG (DEC-0013) part du modèle seul, qui ne fixe ni la taille des nœuds (DEC-0050) ni de mesure de police ; il doit réutiliser les symboles de `design-tokens` et imprimer des textes français dans un document lu hors de l'application.
- Décision : `exporters` dépend de `design-tokens` (aucune règle de `lint:arch` ne l'interdit : `adapters-not-upward` ne vise que `presenters` et `ui-*`), et `ZONE_STROKES` y rejoint `NODE_SYMBOLS`. Un nœud occupe 160 × 80 autour de son centre ; les liens joignent les bords de ces boîtes ; la largeur des textes est estimée (0,52 × corps × caractères), sans mesure. Les libellés français de l'export vivent dans `exporters/src/svg/labels.fr.ts`. `exporters` ajoute la bibliothèque `DOM` à son `tsconfig` et `jsdom` en dépendance de développement, pour que les tests analysent le SVG avec `DOMParser` ; le code de rendu n'utilise pas le DOM.
- Alternatives écartées : dupliquer les symboles dans `exporters` ; mesurer les textes avec un canvas (non pur, non déterministe d'une machine à l'autre) ; vérifier le SVG par expressions régulières (ne prouve pas la bonne formation) ; importer les textes de `ui-react` (interdit : personne n'importe une UI).
- Conséquences : un libellé très long peut déborder de la boîte de son nœud ; les cadres de légende et de cartouche sont légèrement plus larges que leur texte. MVP-010 réutilise `SvgProjectRenderer` pour le PNG.

## DEC-0055 — Disposition automatique : elkjs 0.12.2, zones composées et étape annulable unique
- Date : 2026-12-18
- Statut : Active
- Ticket : MVP-014
- Contexte : DEC-0013 prévoit elkjs derrière le port `LayoutEngine`, relancé à la demande. Le modèle ne fixe ni la taille des nœuds (DEC-0050) ni l'appartenance d'un nœud à une zone, et la disposition doit tourner dans le navigateur comme sous Node.
- Décision : `elkjs` 0.12.2 (dist-tag `latest` ; 0.13.0 n'est pas étiquetée) est importé par `elkjs/lib/elk.bundled.js`, sans worker, et chargé au premier appel par un `import()` dynamique (environ 1,5 Mo de moins dans le bundle initial). `ElkLayoutEngine` (`client-infra`) utilise `layered` vers la droite, `INCLUDE_CHILDREN`, une graine fixe et des espacements fixes répétés à chaque niveau ; un nœud occupe 192 × 80 (carte de l'éditeur et boîte SVG). Chaque zone devient un nœud composé rangé sous son `parentId` ; un nœud appartient à la plus petite zone contenant son centre ; un lien est placé dans le plus proche conteneur commun. Le coin supérieur gauche du résultat est recalé sur celui du schéma courant (ELK peut laisser une marge avant le premier élément) : redisposer un schéma déjà disposé ne le déplace pas. `EditorViewModel.autoLayout()` dispose la vue active au moment de la demande, applique positions et rectangles en un seul `commit` (une seule annulation), ignore un appel pendant une disposition en cours et n'ajoute aucune étape quand rien ne bouge. Le faux `fakeExportPorts` de `test-kit` devient `fakeEditorPorts` et fournit aussi un `FakeLayoutEngine`.
- Alternatives écartées : `elkjs/lib/main` avec worker (configuration Vite supplémentaire pour un schéma de quelques dizaines de nœuds) ; déduire les sous-zones de la géométrie dans l'adaptateur (le `parentId` est déjà tenu à jour par l'éditeur et validé par le domaine) ; tous les liens au niveau racine (contenance des arêtes hiérarchiques laissée à ELK).
- Conséquences : la disposition s'exécute sur le fil principal (quelques dizaines de millisecondes pour l'exemple) ; au-delà de plusieurs centaines de nœuds, un worker sera à reconsidérer (DEC-0013, §10). Les zones sont redimensionnées à leur contenu ; une zone vide prend 240 × 160. Les liens ne sont pas reroutés (hors périmètre).

## DEC-0056 — Recadrage après disposition : compteur `fitRequest` et `fitView` différé de React Flow
- Date : 2026-12-18
- Statut : Active
- Ticket : MVP-016
- Contexte : après « Disposer automatiquement » (DEC-0055), le résultat déborde souvent de l'écran, la vue n'étant cadrée qu'à l'ouverture. La règle d'or interdit au view-model d'appeler React Flow. La story n'existait ni dans `BACKLOG_MVP.yaml` ni dans `docs/backlog/stories/` au départ du ticket.
- Décision : `EditorSnapshot.fitRequest` est un compteur (0 à la création, jamais remis à zéro, non persisté) incrémenté par `autoLayout()` seulement quand la disposition ajoute une étape **et** que sa vue est encore la vue affichée ; échec, disposition sans effet, autre commande, annulation, rétablissement et changement de vue le laissent inchangé. Une disposition terminée après un changement de vue ne recadre rien, pas même au retour sur la vue disposée. `diagram-canvas.tsx` compare la valeur reçue à la dernière vue (référence initialisée au montage, donc pas de recadrage au remontage du canevas) et appelle `fitView(fitViewOptions)` (`maxZoom: 1`, les options du cadrage à l'ouverture) ; React Flow 13 met cet appel en file jusqu'à la prochaine mise à jour des nœuds, donc après le rendu des nouvelles positions, sans `requestAnimationFrame` ni délai. MVP-016 est ajoutée au backlog sous EP05 « Démo et suite » (P2, XS, jalon M2, dépend de MVP-014), comme MVP-015 : EP02 est au jalon M1 et le validateur refuse une story plus tardive que son épic. L'e2e zoome quatre fois avant la disposition pour que le contrôle de contenance prouve un recadrage plutôt que le cadrage d'ouverture. Zoom minimal : `fitView` est borné par le `minZoom` du canevas (0,5 par défaut dans React Flow). L'exemple réseau disposé mesure environ 3 270 × 510 px (fonctionnel : 2 240 × 280), soit un zoom d'environ 0,2 dans un canevas de 770 px (fenêtre de 1 280 px) : à 0,5, la CI a constaté 12 éléments hors du canevas. Le `minZoom` de `<ReactFlow>` passe à 0,1 ; il vaut aussi pour le cadrage à l'ouverture et pour le zoom arrière de l'utilisateur. Taille du backlog : `test_validate_backlog.py` plafonnait le backlog réel à 15 stories (volume cité dans le contexte de DEC-0048) ; le plafond passe à 20 pour accueillir les stories de suite après la démo tout en gardant un garde-fou contre un backlog qui gonfle.
- Alternatives écartées : un booléen `shouldFit` à acquitter par l'UI (commande de plus et état à synchroniser) ; un événement ou un callback du view-model (sort du contrat `getSnapshot()` / `subscribe()`) ; recadrer aussi au retour sur la vue disposée (comportement surprenant, hors critères) ; animer le recadrage (hors périmètre).
- Conséquences : toute future commande qui doit recadrer (par exemple après import) réutilise `fitRequest`. Le zoom choisi par l'utilisateur est perdu à chaque disposition appliquée ; il reste rattrapable par les contrôles de zoom. Sur un grand schéma disposé, les libellés deviennent petits après recadrage : c'est le prix de « tout voir », l'utilisateur zoome ensuite sur la partie qui l'intéresse.

## DEC-0057 — Suppression du dossier `apps/web/7COREPACK_HOME/` commité par erreur
- Date : 2026-12-18
- Statut : Active
- Ticket : US-022 (suite de MVP-016)
- Contexte : le commit `7ad9e6d` (MVP-016) a ajouté `apps/web/7COREPACK_HOME/bin/{pnpm,pnpx,yarn,yarnpkg}`, quatre liens symboliques vers `../../../../../usr/local/lib/node_modules/corepack/dist/*.js`. Ce sont les lanceurs que crée `corepack enable --install-directory "$$COREPACK_HOME/bin"`, lancé par le service `web` de l'aperçu Blame (image `node:24-bookworm`, dépôt monté sur `/workspace`, `working_dir: /workspace/apps/web`). Quand cette commande atteint le shell sans que `$$` soit ramené à `$`, le shell remplace `$$` par son PID (7 dans le conteneur) : le chemin devient `7COREPACK_HOME/bin`, relatif au dossier `apps/web`, donc écrit dans le dépôt. La cible des liens n'existe que dans ce conteneur ; sous Windows (`core.symlinks=false`) ce sont des fichiers texte d'une ligne. Rien dans le projet ne les utilise : pnpm s'installe par `npm install -g` (DEC-0027) et l'aperçu utilise `/tmp/corepack-cache`.
- Décision : le dossier est supprimé du dépôt et `*COREPACK_HOME/` est ajouté au `.gitignore` racine, pour qu'un nouveau lancement de l'aperçu ne puisse plus le faire commiter.
- Alternatives écartées : le garder (artefact machine sans usage, liens cassés hors du conteneur) ; l'ignorer seulement dans `apps/web` (les services `api` et `desktop` lancent la même commande depuis leur propre dossier) ; corriger la commande de l'aperçu (fichier généré par Blame dans `.blame/`, hors dépôt).
- Conséquences : le dossier peut réapparaître localement à chaque démarrage de l'aperçu ; il est ignoré par git et peut être effacé sans risque.

## DEC-0058 — Docker Compose optionnel pour le web local
- Date : 2026-12-18
- Statut : Active
- Ticket : US-023
- Contexte : lancer le web avec la même commande sous Linux et Windows, sans Node.js ni pnpm sur l'hôte, tout en respectant l'usage local de DEC-0042.
- Décision : Compose publie le web statique sur la boucle locale et propose l'API PGlite dans un profil optionnel. nginx résout le service API à la demande pour que le web démarre même quand ce service est absent.
- Alternatives écartées : publier directement le port API ou exiger que l'API démarre avec nginx ; le web n'en dépend pas.
- Conséquences : aucun changement au développement natif ni au déploiement ; seul le conteneur API utilise le volume PGlite.

## DEC-0059 — Points de connexion déplaçables sur le contour des cartes
- Date : 2026-12-18
- Statut : Active
- Ticket : US-026
- Contexte : chaque carte n'avait qu'un point d'arrivée fixe en haut et un point de départ fixe en bas ; l'utilisateur veut faire glisser ces points autour de la carte et que les liens s'y raccrochent.
- Décision : `DiagramNode` reçoit deux champs facultatifs `sourceAnchor` et `targetAnchor` (`{ side: 'top' | 'right' | 'bottom' | 'left'; offset: 0..1 }`), absents par défaut (milieu du bas et milieu du haut) : les projets existants restent lisibles sans changer `schemaVersion`. `EditorViewModel.moveAnchor(id, 'source' | 'target', anchor)` les modifie en une étape annulable. Dans le canevas, on attrape le point comme pour créer un lien : relâché sur une autre carte, il crée le lien ; relâché sur sa propre carte ou à moins de 24 px, il est déplacé sur le côté le plus proche, calé sur la grille de 16 px et écarté des coins. Pendant le glisser, un point fantôme montre où il sera posé. `useUpdateNodeInternals` fait remesurer les points pour que les liens suivent.
- Alternatives écartées : liens « flottants » rattachés automatiquement au côté le plus proche (l'utilisateur veut choisir le point) ; position du point seulement à l'écran (perdue au rechargement) ; une poignée de déplacement séparée du point (deux cibles minuscules au même endroit) ; un point par lien (modèle et interface plus lourds).
- Conséquences : l'export SVG/PNG continue de tracer les liens de centre à centre, sans tenir compte des points. Les cartes gardent un seul point de départ et un seul point d'arrivée.

## DEC-0060 — Fin du cadre MVP : ASIT devient un produit complet
- Date : 2026-12-29
- Statut : Active
- Ticket : aucun (demande directe du responsable du projet)
- Contexte : le recadrage du 2026-12-17 limitait ASIT à une démo locale le 2026-12-18 et interdisait aux agents les comptes, le temps réel, le catalogue et le déploiement. La démo est passée ; ces sujets sont maintenant demandés et ces interdits bloqueraient les agents.
- Décision : les interdits du MVP sont levés. Sont au programme : catalogue et import de machines, comptes et organisations, collaboration, déploiement sur la VM de l'école, distribution du desktop. DEC-0039, DEC-0040, DEC-0041, DEC-0042, DEC-0045 et DEC-0047 sont remplacées. Les choix techniques antérieurs sur ces sujets (DEC-0014 Yjs et Hocuspocus, DEC-0017 recherche PostgreSQL, DEC-0018 Better Auth) servent de point de départ, à confirmer ou remplacer par les tickets concernés. Le projet n'a pas de budget : toute dépense demande un accord humain.
- Alternatives écartées : lever les interdits un par un dans chaque ticket (consignes contradictoires pendant des semaines) ; revenir au backlog bêta archivé (périmètre et calendrier différents).
- Conséquences : `CLAUDE.md` est réécrit. Le modèle décrit par DEC-0047 (`Project { meta, network, functional, hosting[] }`, zones en rectangles, coordonnées absolues) reste celui du code tant qu'une décision ne le change pas. DEC-0043 (télémétrie, retours, RGPD outillé) et DEC-0044 (stockage local derrière un port) restent actives ; les tickets de comptes et de stockage les feront évoluer.

## DEC-0061 — Parité web et desktop, desktop autonome
- Date : 2026-12-29
- Statut : Active
- Ticket : aucun (demande directe du responsable du projet)
- Contexte : le desktop est la version la plus importante du projet et s'adresse à des organisations qui ne veulent pas que leurs schémas sortent de leur réseau.
- Décision : toute fonctionnalité du site existe et est testée sur le desktop. Le desktop fonctionne sans aucun serveur public ASIT ; ses données restent sur le poste ou dans le réseau de l'organisation. Différences admises : (1) catalogue : données de démonstration et Icecat sur le web, machines créées ou importées sur le desktop ; (2) connexion à une CMDB : desktop, comptes Organisation ; (3) stockage : serveur du site sur le web, poste ou infrastructure de l'organisation sur le desktop ; (4) collaboration : serveur du site sur le web, pair à pair ou serveur interne sur le desktop ; (5) présentation et téléchargement : web seulement.
- Alternatives écartées : desktop client du serveur public (contraire à l'exigence d'autonomie) ; deux applications distinctes (double travail, divergence).
- Conséquences : toute fonction dépendant d'un serveur passe par un port avec un adaptateur utilisable par le desktop. Une nouvelle différence demande une nouvelle décision.

## DEC-0062 — Format de projet : migrations à la lecture et projets plus récents protégés
- Date : 2027-01-01
- Statut : Active
- Ticket : #69
- Contexte : `parseProject` refusait tout projet dont `schemaVersion` différait de 1 et ignorait les champs inconnus. Les tickets du designer et du catalogue vont enrichir le format. Une application ancienne qui ouvre un projet enrichi supprimerait les nouveaux champs à l'enregistrement, et un projet trop récent était présenté comme « illisible », avec le conseil de le supprimer.
- Décision : `packages/domain` porte une chaîne ordonnée de migrations pures (version n vers n + 1), appliquée en mémoire à la lecture, avant la vérification de forme. Toute donnée saisie ou choisie par l'utilisateur ajoutée au format augmente `schemaVersion`, même si le champ est facultatif ; un champ facultatif sans changement de version est réservé aux valeurs recalculables. Un projet plus récent que l'application donne l'erreur dédiée `PROJECT_TOO_RECENT` : il n'est ni ouvert ni renommé, `ProjectRepository.save` refuse de l'écraser, et l'écran invite à mettre ASIT à jour. Un projet de référence figé par version est conservé dans les tests. La version courante reste 1 : aucun changement de format n'est livré ici.
- Alternatives écartées : conserver les champs inconnus à la réécriture (ils deviendraient incohérents avec un schéma modifié par une application qui ne les comprend pas) ; n'augmenter la version que pour les changements incompatibles (perte silencieuse de données) ; réécrire le stockage dès la lecture (modifie un fichier que l'utilisateur n'a fait qu'ouvrir) ; une bibliothèque de migration (le domaine n'a aucune dépendance).
- Conséquences : un projet enregistré par une version récente n'est plus lisible par une version plus ancienne dès que le format évolue. Chaque enregistrement relit d'abord l'entrée existante. Les points de connexion (DEC-0059), ajoutés sans changer de version, restent en version 1. Règles et marche à suivre : `docs/technique/format-projet.md`.

## DEC-0063 — Presse-papiers interne à l'application et liste unique des raccourcis
- Date : 2027-01-01
- Statut : Active
- Ticket : #76
- Contexte : il faut copier des éléments dans un schéma et d'un projet à l'autre, sur le web et le desktop, et afficher une aide qui liste exactement les raccourcis actifs.
- Décision : le contenu copié reste en mémoire dans `EditorClipboard` (`presenters`), partagé par les éditeurs successifs d'une même application. Le collage est limité à la vue d'origine, car les types de nœuds et de zones diffèrent. Les liens « héberge » ne sont pas copiés. Les raccourcis sont déclarés dans une seule liste de `ui-react`, lue par le clavier et par la fenêtre d'aide ; ils sont comparés à `KeyboardEvent.key` (le caractère produit), pour suivre la disposition du clavier.
- Alternatives écartées : le presse-papiers du système (permissions du navigateur, contenu externe à valider, schéma exposé aux autres logiciels) ; convertir les types d'une vue à l'autre (sens perdu) ; les raccourcis dans le menu Electron (deux listes, comportement différent du web).
- Conséquences : pas de copie entre deux onglets ou deux fenêtres, ni après un redémarrage. Passer au presse-papiers du système demanderait un port et une nouvelle décision.

## DEC-0064 — Alignement, répartition et lignes-guides calculés dans le view-model
- Date : 2027-01-01
- Statut : Active
- Ticket : #76
- Contexte : aligner et répartir demande la taille des éléments, or le modèle ne stocke que le centre des nœuds (DEC-0050) et la grille de 16 px ne permet pas toujours des écarts égaux.
- Décision : le calcul est fait dans `presenters`, sans React, avec une taille de nœud fixe (`NODE_SIZE`, 192 × 64) que le canevas reprend. L'exactitude passe avant la grille : un alignement ou une répartition peut placer un élément hors des pas de 16 px. Les lignes-guides attirent l'élément déplacé à moins de 8 px, la moitié du pas, pour que tout alignement reste atteignable à la souris. L'alignement décale les nœuds qui se superposeraient : un nœud caché sous un autre passe pour supprimé.
- Alternatives écartées : arrondir à la grille (écarts inégaux) ; lire les tailles dans React Flow (règle non testable sans interface) ; une bibliothèque de lignes-guides (dépendance pour un calcul court).
- Conséquences : si les cartes changent un jour de taille, `NODE_SIZE` doit suivre ou devenir propre à chaque nœud.

## DEC-0065 — Un seul tracé des liens et une seule taille de carte, dans le domaine
- Date : 2027-01-01
- Statut : Active
- Ticket : #71
- Contexte : l'éditeur traçait les liens avec React Flow, l'export les tirait de centre à centre sans tenir compte des points de connexion (DEC-0059). Une carte mesurait 192 × 64 dans l'éditeur, 160 × 80 dans l'export (DEC-0054) et 192 × 80 pour la disposition automatique (DEC-0055).
- Décision : `linkPath` et `NODE_SIZE` (192 × 64) vivent dans `packages/domain/src/geometry/`, seul endroit que l'éditeur (par `presenters`) et `exporters` peuvent partager selon `lint:arch`. Le tracé reprend les règles de React Flow, pour ne pas changer l'aspect des schémas existants, et un test compare les deux. L'export dessine désormais la même carte que l'éditeur. Un trait s'arrête à 8 px de la carte du côté d'une flèche. Ces règles remplacent les tailles de DEC-0054 et DEC-0055, la conséquence de DEC-0059 sur l'export et l'emplacement de `NODE_SIZE` donné par DEC-0064 ; le reste de ces décisions tient.
- Alternatives écartées : appeler React Flow depuis l'export (dépendance à React, tracé lié à l'écran) ; garder deux calculs et les comparer par des tests (écart à chaque évolution) ; une fonction déjà ouverte aux points de passage et aux autres formes (aucune donnée du modèle ne les porte encore, voir #72 et #73).
- Conséquences : les exports changent d'aspect par rapport aux versions précédentes. La disposition automatique est un peu plus compacte en hauteur. Toute évolution du tracé se fait dans le domaine et profite à l'éditeur et à l'export.

## DEC-0066 — Points de passage des liens, format de projet en version 2
- Date : 2027-01-01
- Statut : Active
- Ticket : #73
- Contexte : le parcours d'un lien était entièrement calculé ; l'utilisateur ne pouvait pas lui faire éviter un élément. Le ticket dépendait de #72 (formes), elle-même en attente de l'audit des normes (#68).
- Décision : `DiagramLink` reçoit `waypoints`, liste ordonnée facultative de coordonnées absolues. Comme c'est un choix de l'utilisateur, le format passe en version 2 (DEC-0062), avec une migration sans conversion. Le lien reste à angles droits entre les points. Les points suivent quand les deux extrémités bougent du même décalage et restent en place sinon. La disposition automatique les efface, dans la même étape annulable, car ils ont été choisis pour les anciennes positions. Livré avant #72, avec la seule forme existante.
- Alternatives écartées : coordonnées relatives aux cartes (un point se déplacerait quand on bouge une seule extrémité) ; garder les points après une disposition automatique (détours sans rapport avec les nouvelles positions) ; imposer les angles et non des points (ne se transpose pas aux formes courbe et droite) ; attendre #72 (aucune dépendance technique pour les angles droits).
- Conséquences : un projet enregistré en version 2 ne s'ouvre plus dans une application plus ancienne. #72 devra définir le tracé des formes courbe et droite avec des points de passage.

## DEC-0067 — Notation propre à ASIT, appuyée sur les seuls textes ouverts
- Date : 2027-01-01
- Statut : Active
- Ticket : #68
- Contexte : DEC-0038 s'appuyait sur des extraits de moteur de recherche. L'audit a ouvert les textes de l'ANSSI, d'UML 2.4.1, de C4, des WCAG 2.2 et l'extrait public d'ISO/IEC/IEEE 42010:2022. ArchiMate et les normes de symboles IEC et ISO n'ont pas pu l'être.
- Décision : DEC-0038 est confirmée pour les deux vues, le lien « héberge », les informations obligatoires et la règle « jamais la couleur seule ». Elle est précisée ainsi : (1) la notation est propre à ASIT, inspirée du guide de cartographie de l'ANSSI et de C4 ; ArchiMate n'est plus cité dans la légende ; (2) la forme des liens, le nombre de points de connexion et la couleur des zones sont libres, sans avertissement à l'utilisateur ; (3) le modèle et les caractéristiques d'un équipement peuvent figurer dans la vue réseau, et une machine n'apparaît dans la vue fonctionnelle que par le lien « héberge » ; (4) toute couleur choisie par l'utilisateur est expliquée dans la légende.
- Alternatives écartées : adopter une notation complète (UML ou ArchiMate : trop de types, et une conformité à démontrer) ; garder la mention d'ArchiMate (non vérifiée) ; acheter les normes ISO et IEC (pas de budget, DEC-0060).
- Conséquences : #70, #72, #74 et #81 peuvent s'appuyer sur `docs/produit/AUDIT_NORMES.md`. L'audit doit encore être relu par un second membre. Si ArchiMate ou une norme non ouverte devient accessible et contredit un verdict, une nouvelle décision le remplacera.
