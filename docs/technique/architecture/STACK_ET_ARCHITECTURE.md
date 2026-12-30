# ASIT-v2 — Stack technique et architecture logicielle

Document de référence (ticket #4, agent A3, 2026-12-16). Il fait foi pour A4 (squelette, CI), A5/A6 (backlog) et
tout agent qui code. Toute dérogation passe par une nouvelle décision `DEC-NNNN` dans
[`docs/decisions/JOURNAL.md`](../../decisions/JOURNAL.md) ; les décisions de ce document sont **DEC-0009 à DEC-0026**.

> **Depuis le 2026-12-29 (DEC-0060, DEC-0061)** : le cadre MVP décrit ci-dessous est levé. Comptes, temps réel, catalogue et
> déploiement reviennent au programme ; les sections concernées servent de point de départ, à confirmer par leurs tickets.
>
> **Recadrage du 2026-12-17 (DEC-0039 à DEC-0049, ticket #19)** : projet étudiant sans budget, exécuté en local, MVP de
> démo. Sont **remplacés** : l'hébergement OVHcloud, Caddy et les sauvegardes (§2.12, §8 ; DEC-0042), Better Auth et les
> sessions (§2.11 ; DEC-0040), Yjs/Hocuspocus (§2.5 ; DEC-0041), la télémétrie, les retours et le RGPD outillé (§3.8, §3.9 ;
> DEC-0043), la recherche catalogue (§2.8 ; DEC-0045), shadcn/ui, Tailwind et React Router (§2.3 ; DEC-0049). La persistance
> du MVP est locale au navigateur (DEC-0044) ; Fastify, PGlite et Drizzle restent pour la suite. Le reste (TypeScript,
> architecture hexagonale, React Flow + elkjs, Electron, tests, CI) reste en vigueur.

Entrées : [`docs/produit/produit-analyse/01_ANALYSE_ASIT_DOCS.md`](../../produit/produit-analyse/01_ANALYSE_ASIT_DOCS.md) (périmètre, F-ids, questions
Q1-Q19), [`docs/produit/produit-analyse/02_AUDIT_PROTOTYPE.md`](../../produit/produit-analyse/02_AUDIT_PROTOTYPE.md) (prototype), notes `ai-memory`
« Architecture technique et choix de stack » et « Organisation, équipe et planning interne » d'ASIT_docs.

---

## 0. Résumé (une page)

| Sujet | Choix | DEC |
|---|---|---|
| Langage | **TypeScript strict partout** (client, serveur, desktop, scripts) ; Node.js 24 LTS | 0009 |
| Livraison | **Web** (SPA) **et desktop** (Electron) à partir du **même code applicatif et de la même UI** | 0009, 0011 |
| Architecture | Hexagonale : `domain` → `application` (cas d'usage + ports) → `presenters` (view-models headless) → `ui-*` (remplaçable) ; adaptateurs à la périphérie ; règles contrôlées en CI par **dependency-cruiser** + dépendances pnpm strictes | 0010 |
| Desktop | **Electron** (renderer = bundle local de l'app web, protocole `app://`), packaging electron-builder | 0011 |
| UI | **React 19 + Vite (SPA) + React Router**, Tailwind CSS 4 + shadcn/ui (Radix), jetons de design dans un paquet dédié | 0012 |
| Éditeur de schéma | **React Flow (@xyflow/react)** pour l'écran ; disposition automatique **elkjs** ; exports rendus depuis le modèle (SVG pur TS), pas par capture d'écran | 0013 |
| Temps réel | **Yjs + Hocuspocus** derrière un port `DiagramDocument` | 0014 |
| Backend | **Monolithe modulaire Fastify 5**, API REST `/api/v1` validée par des contrats **Zod** partagés ; pas de microservice, broker, Go ni Elasticsearch en bêta | 0015 |
| Données | **PostgreSQL 19 + Drizzle ORM**, migrations SQL versionnées ; **PGlite** (Postgres en WASM) pour les tests et le dev, donc sans Docker | 0016 |
| Recherche catalogue | PostgreSQL `pg_trgm` + plein texte ; catalogue = jeu importé, daté, sourcé | 0017 |
| Auth | **Better Auth** (sessions en base) : cookie httpOnly (web), jeton bearer chiffré par `safeStorage` (desktop) ; liens de confirmation signés à 7 jours | 0018 |
| Outillage | pnpm workspaces + Turborepo, ESLint + typescript-eslint, Prettier, TypeScript 6.0 | 0019 |
| Tests | Vitest (unitaires, intégration, presenters headless), Playwright (e2e web **et** desktop via `_electron`), axe-core | 0020 |
| Bêta | 1 VPS **OVHcloud (France)** + Docker Compose (Caddy, app, PostgreSQL) + sauvegardes Object Storage ; desktop distribué par GitHub Releases + electron-updater | 0021 |
| Observabilité / retours | Logs pino, sonde de disponibilité, tables internes `usage_events` et `feedback`, aucun traceur tiers | 0022 |
| Import / export | CSV papaparse, XLSX read/write-excel-file, SVG/PNG maison, PDF jsPDF + svg2pdf.js, PPTX pptxgenjs ; ordre : XLSX + PNG/SVG → PPTX → PDF | 0023 |
| Charge, mobile, hors-ligne | Objectifs chiffrés (§3.10) ; mobile limité à F08 ; pas de hors-ligne en bêta, architecture prête | 0024 |
| Autres questions A1 §9 | Règles par défaut A1 appliquées | 0025 |
| Commandes | Noms standard imposés à A4 (§7) | 0026 |

**Preuves (spike jetable hors dépôt, 2026-12-16, Windows 11, Node 24.14.1)** :
- PGlite 0.6.3 (PostgreSQL 19.0 en WASM) + drizzle-orm 0.45.4 + extension `pg_trgm` : création de table, index GIN
  trigramme, insertion Drizzle, recherche par similarité → OK en 1,1 s, sans Docker (le démon Docker n'était pas
  démarré sur la machine : `docker info` → « failed to connect to the docker API »).
- Hocuspocus 4.11 + Yjs 13.6 : serveur en processus, 2 clients Node authentifiés par jeton, une modification de A
  vue par B, document persisté via `onStoreDocument` → OK.
- Electron 45.7 lancé et piloté par Playwright (`_electron.launch`, clic, lecture du DOM) avec `contextIsolation`,
  `sandbox`, `nodeIntegration: false` → OK en 14 s (premier lancement compris).
- Versions courantes relevées par `npm view` le 2026-12-16 (versions exactes figées par A4 dans le lockfile) :
  React 19.3, Vite 8.4, Vitest 5.1, React Router 8.5, @xyflow/react 13.1, Tailwind 4.3, Fastify 5.12, Zod 4.6,
  drizzle-orm 0.45 / drizzle-kit 0.31, Better Auth 1.7, Hocuspocus 4.11, Electron 45.7, electron-vite 6.0,
  electron-builder 26.18, Playwright 1.66, Turborepo 2.11, dependency-cruiser 18.9, ESLint 10.17,
  typescript-eslint 8.76 (TypeScript `>=4.8.4 <6.1.0`, d'où **TypeScript 6.0** et non 7.0).

---

## 1. Exigences et hypothèses de dimensionnement

### 1.1 Exigences imposées (utilisateur, 2026-12-16)

| # | Exigence | Réponse (détail §9) |
|---|---|---|
| E1 | Web **et** desktop, maximum de code partagé | Une seule UI et un seul cœur applicatif ; seuls 3 petits paquets diffèrent (`platform-web`, `platform-desktop`, `apps/desktop`) |
| E2 | UI séparée, remplaçable intégralement | Presenters headless + règles de dépendances vérifiées en CI |
| E3 | Développé par des agents IA | TypeScript strict, bibliothèques très répandues, tests rapides et déterministes, un seul langage |
| E4 | Testable sur le runner self-hosted Windows | Tout (y compris BDD et e2e desktop) tourne sous Windows sans Docker |
| E5 | Bêta mars-mai 2027, petite équipe, pas de sur-ingénierie | Monolithe modulaire, 1 VPS, 1 base, pas de broker/ES/Go |

### 1.2 Contraintes issues de l'analyse (A1/A2)

- Parcours prioritaire S1 (A1 §4) : import CSV/XLSX → schéma généré → complétion → validation par équipes (lien
  externe sans compte) → cible à plusieurs avec différences → liste des composants → dossier comité, versions figées.
- Exigences officielles de la bêta (A1 §2) : testeur identifiable, mesures d'usage, retours intégrés, export figé
  (F19-F21), RGPD en self-service (F25), projet d'exemple fictif (F22).
- Maquette provisoire (v2 le 28/02/2027, v3 le 30/04/2027) → l'UI **changera pendant la bêta** : c'est la raison
  concrète d'E2.
- Prototype (A2) : 0 test, données en `localStorage`, aucun modèle métier ; on ne reprend que des idées
  (éditeur, découpage produit/spécifications), pas de code.
- Équipe (ai-memory) : React, SQL et Next.js de base connus ; Go et Konva inconnus ; Docker réseau, microservices
  et RBAC faibles.

---

## 2. Comparatifs

### 2.0 Méthode de notation

Chaque option est notée de 1 (mauvais) à 5 (excellent) sur six critères pondérés. Score maximal : 55.

| Critère | Poids | Ce qui est évalué |
|---|---|---|
| Adéquation aux exigences (E1-E5, périmètre F01-F25) | ×3 | Couvre-t-elle le besoin sans contorsion ? |
| Coût de maîtrise par l'équipe | ×2 | Compétences déclarées, courbe d'apprentissage |
| Robustesse pour agents IA | ×2 | Présence dans les données d'entraînement, typage, stabilité de l'API, erreurs explicites |
| Testabilité sous Windows (runner self-hosted) | ×2 | Tests rapides, déterministes, sans service externe ni Docker |
| Licence | ×1 | Libre et permissive = 5 ; restrictions ou SaaS propriétaire = bas |
| Maturité | ×1 | Ancienneté, maintenance, communauté |

Une option qui viole une exigence imposée est **éliminée** quel que soit son score.

### 2.1 Langage principal

| Option | Adéq. ×3 | Maîtrise ×2 | IA ×2 | Test Win ×2 | Licence | Maturité | Total |
|---|---|---|---|---|---|---|---|
| **TypeScript partout (Node 24 LTS)** | 5 | 4 | 5 | 5 | 5 | 5 | **53** |
| TypeScript front + Go back (plan 2026) | 3 | 1 | 4 | 4 | 5 | 5 | 37 |
| TypeScript front + Rust (Tauri) | 3 | 1 | 3 | 3 | 5 | 4 | 33 |

Un seul langage permet de partager le domaine (différences, liste des composants, contrôle de complétude) entre client
et serveur. L'équipe ne connaît pas Go, et les agents ne travaillent bien que dans un seul écosystème outillé de bout en bout.
Node 24 est la LTS active (support jusqu'en avril 2028) et c'est la version installée sur la machine.

### 2.2 Shell desktop

| Option | Adéq. ×3 | Maîtrise ×2 | IA ×2 | Test Win ×2 | Licence | Maturité | Total |
|---|---|---|---|---|---|---|---|
| **Electron** | 5 | 4 | 5 | 5 | 5 | 5 | **53** |
| Tauri 2 | 4 | 2 | 3 | 3 | 5 | 4 | 37 |
| PWA installable (sans shell) | 2 | 5 | 5 | 4 | 5 | 4 | 43, **éliminée** (E1 : pas un logiciel lourd, accès fichiers limité) |

- **Electron** embarque le même Chromium que celui des tests e2e web : le rendu est identique sur Windows, macOS et
  Linux. Le processus principal est en TypeScript, donc il n'y a pas de second langage. Playwright pilote Electron
  (vérifié), si bien qu'**un seul outil d'e2e** couvre le web et le desktop.
  Inconvénients : un binaire d'environ 100 Mo et une surface d'attaque à durcir (§3.8).
- **Tauri 2** : binaire léger et sécurité par capacités. Mais toute commande native s'écrit en Rust (inconnu de
  l'équipe), et le rendu dépend de la WebView de l'OS (WebView2, WebKitGTK, WKWebView), donc diffère entre plateformes. Côté e2e,
  il faut `tauri-driver` + WebdriverIO, un second outil limité à Windows et Linux.
  Une branche `tauri-demo` existait dans le prototype (DEC-0001) ; elle n'a pas été lue et n'entre pas en compte.

### 2.3 Framework UI et méta-framework web

| Option | Adéq. ×3 | Maîtrise ×2 | IA ×2 | Test Win ×2 | Licence | Maturité | Total |
|---|---|---|---|---|---|---|---|
| **React 19 + Vite (SPA) + React Router** | 5 | 5 | 5 | 5 | 5 | 5 | **55** |
| Vue 3 + Vite (ou Nuxt) | 4 | 2 | 4 | 5 | 5 | 5 | 44 |
| Svelte 5 + SvelteKit | 4 | 2 | 3 | 5 | 5 | 4 | 41 |
| Next.js (App Router, prototype) | 2 | 4 | 4 | 4 | 5 | 5 | 40 |

- Application derrière authentification : le SEO et le SSR ne servent à rien. Une **SPA statique** se charge telle quelle dans
  Electron et se sert en fichiers statiques sur le web.
- Next.js est écarté : les Server Components et les Server Actions mêlent UI et accès aux données, ce qui contredit E2.
  Il faut aussi un serveur Node ou un export statique limité pour Electron, et Next ne gère pas les WebSockets.
- React est connu de l'équipe et le plus représenté dans les données des LLM. L'UI étant remplaçable (§3.3), passer
  à Vue ou Svelte plus tard reste possible sans toucher au cœur.
- Routeur : React Router (mode SPA), choisi pour sa notoriété. TanStack Router (mieux typé) est écarté pour cette
  seule raison. Le routeur appartient à la couche UI.

**Kit de composants**

| Option | Adéq. ×3 | Maîtrise ×2 | IA ×2 | Test Win ×2 | Licence | Maturité | Total |
|---|---|---|---|---|---|---|---|
| **Tailwind CSS 4 + shadcn/ui (Radix)** | 5 | 4 | 5 | 5 | 5 | 4 | **51** |
| MUI | 3 | 3 | 5 | 5 | 5 | 5 | 44 |
| Mantine | 4 | 2 | 4 | 5 | 5 | 4 | 42 |

shadcn/ui copie les composants dans le dépôt : on les possède et on peut les retoucher librement. Radix assure
l'accessibilité clavier et ARIA (RGAA). Tailwind était déjà utilisé dans le prototype. MUI impose un look Material,
éloigné du style « plan d'architecte » de `DESIGN.md`.

### 2.4 Rendu de l'éditeur graphique

| Option | Adéq. ×3 | Maîtrise ×2 | IA ×2 | Test Win ×2 | Licence | Maturité | Total |
|---|---|---|---|---|---|---|---|
| **React Flow (@xyflow/react)** | 5 | 4 | 5 | 5 | 5 | 5 | **53** |
| JointJS (cœur MPL) | 4 | 2 | 3 | 4 | 3 | 5 | 38 |
| Konva / react-konva (prototype) | 3 | 2 | 4 | 2 | 5 | 5 | 35 |
| tldraw | 3 | 3 | 3 | 3 | 1 | 4 | 32 |

- **React Flow** fournit le zoom, le déplacement, la mini-carte, la sélection multiple, les poignées, les liens en
  équerre (`step`/`smoothstep`), les groupes (zones) et le rendu partiel des éléments visibles.
  Les nœuds sont du **DOM**, ce qui apporte l'accessibilité au clavier, le focus, les libellés ARIA, le style Tailwind et
  des sélecteurs Playwright stables.
  Licence MIT. **Svelte Flow** (même équipe) existe si l'UI change de framework.
- Konva dessine dans un `<canvas>` : l'accessibilité (exigence RGAA, « clavier à 100 % » d'A1 §5), la mini-carte et le
  routage des liens sont à construire. Le canvas est opaque pour Playwright (clics par coordonnées), et l'équipe déclare une
  maîtrise de Konva à 5 %.
- tldraw demande une clé de licence pour la production. C'est un tableau blanc, pas un éditeur de graphe typé.
- **Disposition automatique** (F04) : **elkjs** (EPL-2.0, usage comme dépendance non modifiée, sans obligation
  sur notre code). Il gère les nœuds composés (zones) et le routage orthogonal. Dagre est écarté : pas de zones, et des liens
  orthogonaux médiocres. Placé derrière le port `LayoutEngine`.
- **Exports d'image** : le SVG et le PNG sont générés **depuis le modèle du domaine** par un moteur de rendu SVG en
  TypeScript pur (`packages/exporters`), pas par une capture du DOM (html-to-image). Les exports sont ainsi
  identiques quelle que soit l'UI, déterministes et testables par snapshot. Ils servent aussi au PPTX, en formes natives
  éditables.

### 2.5 Collaboration temps réel (F11)

| Option | Adéq. ×3 | Maîtrise ×2 | IA ×2 | Test Win ×2 | Licence | Maturité | Total |
|---|---|---|---|---|---|---|---|
| **Yjs + Hocuspocus (auto-hébergé)** | 5 | 3 | 4 | 5 | 5 | 5 | **49** |
| Liveblocks (SaaS) | 4 | 4 | 4 | 3 | 2 | 4 | 40 |
| Automerge | 4 | 3 | 3 | 4 | 5 | 3 | 40 |
| WebSocket maison + dernier écrit gagne | 3 | 3 | 3 | 3 | 5 | 1 | 33 |

Yjs (CRDT) gère la fusion des éditions simultanées et la présence (`awareness` : curseurs nommés, sélection).
Hocuspocus (MIT) est le serveur Yjs de référence, en TypeScript. Il offre une authentification par jeton, des hooks de
persistance et se monte dans le même processus que l'API (vérifié par le spike). Liveblocks implique un hébergement
hors UE et une dépendance SaaS. Le document Yjs **n'est jamais exposé au domaine** : le port `DiagramDocument`
manipule des objets du domaine (§3.4).

### 2.6 Backend / API

| Option | Adéq. ×3 | Maîtrise ×2 | IA ×2 | Test Win ×2 | Licence | Maturité | Total |
|---|---|---|---|---|---|---|---|
| **Fastify 5 + Zod (REST, monolithe modulaire)** | 5 | 4 | 5 | 5 | 5 | 5 | **53** |
| Hono | 4 | 4 | 3 | 5 | 5 | 4 | 45 |
| NestJS | 4 | 3 | 4 | 4 | 5 | 5 | 44 |
| Next.js Route Handlers | 2 | 4 | 4 | 3 | 5 | 5 | 38 |
| Go (chi), plan 2026 | 3 | 1 | 4 | 4 | 5 | 5 | 37 |

- Fastify est typé, rapide et très connu. `inject()` permet des tests HTTP en processus sans port réseau. Il fournit des
  plugins officiels : rate-limit, helmet, static, websocket, cookie. Les schémas Zod sont branchés via
  `fastify-type-provider-zod`, d'où l'OpenAPI générée.
- NestJS : décorateurs et injection lourde, beaucoup de code cérémoniel pour une petite équipe.
- **REST + contrats Zod partagés** (`packages/contracts`) plutôt que tRPC : le transport reste indépendant du
  langage du client (future API publique F29) et l'adaptateur client est un simple `fetch` typé.

### 2.7 Base de données et ORM

| Option | Adéq. ×3 | Maîtrise ×2 | IA ×2 | Test Win ×2 | Licence | Maturité | Total |
|---|---|---|---|---|---|---|---|
| **PostgreSQL + Drizzle (tests sur PGlite)** | 5 | 4 | 4 | 5 | 5 | 4 | **50** |
| PostgreSQL + Prisma 7 (prototype) | 4 | 4 | 5 | 3 | 5 | 5 | 46 |
| PostgreSQL + Kysely | 4 | 3 | 3 | 5 | 5 | 4 | 43 |
| SQLite côté serveur | 2 | 4 | 4 | 5 | 5 | 5 | 42 |

- PostgreSQL est le choix historique de l'équipe : JSONB, plein texte, `pg_trgm`, transactions.
- **Drizzle** : schéma en TypeScript sans génération de code, requêtes proches du SQL, migrations SQL versionnées
  (`drizzle-kit generate`). Il gère nativement **PGlite** : de vrais tests d'intégration PostgreSQL **en processus**
  sous Windows, sans Docker (vérifié). Prisma ne supporte PGlite que par un adaptateur communautaire ; sans cela, il
  faudrait Docker ou Testcontainers, et le démon Docker n'est pas garanti sur le runner.
- **Version** : PostgreSQL **19** en production, même majeure que PGlite 0.6, pour la fidélité des tests. Le dev local
  utilise aussi PGlite, persisté dans `.data/`, donc aucun service à installer. Un job CI optionnel rejoue les tests d'intégration
  sur un vrai PostgreSQL 19 (§6.4).
- **Autorisation dans les cas d'usage** (contrôle d'appartenance au projet) plutôt que Row Level Security : c'est plus simple
  à tester et à lire pour des agents, avec une seule source de vérité. Identifiants **UUID v7** (triables par date, 74 bits aléatoires),
  générés par le port `IdGenerator`.

### 2.8 Recherche catalogue

| Option | Adéq. ×3 | Maîtrise ×2 | IA ×2 | Test Win ×2 | Licence | Maturité | Total |
|---|---|---|---|---|---|---|---|
| **PostgreSQL `pg_trgm` + plein texte (`french`)** | 5 | 4 | 5 | 5 | 5 | 5 | **53** |
| Meilisearch | 3 | 3 | 3 | 3 | 4 | 4 | 35 |
| Elasticsearch (plan 2026) | 2 | 2 | 4 | 2 | 3 | 5 | 30 |

Le catalogue de la bêta est un **jeu limité**, saisi ou importé, daté et sourcé (F14, Q6), soit des milliers de lignes au plus.
Elasticsearch imposerait un second stockage à synchroniser, une JVM et une licence ELv2/SSPL/AGPL. La recherche
passe par le port `CatalogSearch` : Meilisearch ou OpenSearch pourront le remplacer après la bêta si le catalogue
grossit (F30).

### 2.9 Monorepo et outillage

| Option | Adéq. ×3 | Maîtrise ×2 | IA ×2 | Test Win ×2 | Licence | Maturité | Total |
|---|---|---|---|---|---|---|---|
| **pnpm workspaces + Turborepo** | 5 | 4 | 5 | 5 | 5 | 5 | **53** |
| npm workspaces seuls | 3 | 5 | 5 | 4 | 5 | 5 | 47 |
| Nx | 5 | 2 | 4 | 4 | 5 | 5 | 45 |

- pnpm interdit les **dépendances fantômes** : un paquet ne peut importer que ce qu'il déclare. C'est un premier verrou
  d'architecture, puisque `ui-react` ne déclare pas `@asit/application` et ne peut donc pas l'importer. Turborepo
  orchestre et met en cache les tâches.
- **Contrôle des frontières** : dependency-cruiser (retenu) plutôt qu'eslint-plugin-boundaries ou les règles de module
  de Nx. Il couvre tous les fichiers, y compris les imports de types, sort un rapport et un graphe, et s'utilise en CLI simple en CI.
- **Lint et format** : ESLint (flat config) + typescript-eslint (règles typées) + Prettier, déjà la convention du
  prototype. Biome est écarté : moins de règles typées, pas de plugin react-hooks équivalent.
- **TypeScript 6.0** : typescript-eslint 8.76 exige `<6.1.0`. On passera à TypeScript 7 (compilateur natif) quand
  typescript-eslint le supportera, par une nouvelle DEC.

### 2.10 Tests

| Besoin | Retenu | Écarté | Raison |
|---|---|---|---|
| Unitaires, intégration | **Vitest** | Jest | ESM et TS natifs, config partagée avec Vite, rapide, mode watch |
| Composants React | **Vitest + Testing Library + jsdom** | Vitest browser mode | Suffisant : la logique est dans les presenters ; tests UI volontairement légers |
| E2E web | **Playwright** | Cypress | Multi-navigateurs, parallèle, traces, gère aussi Electron |
| E2E desktop | **Playwright `_electron`** | WebdriverIO + wdio-electron-service | Un seul outil, vérifié sous Windows. L'API `_electron` est marquée expérimentale ; repli documenté : WebdriverIO |
| Accessibilité | **@axe-core/playwright** (MPL-2.0, dépendance de dev) | Audit manuel seul | Contrôle automatique RGAA/WCAG sur chaque écran du parcours |
| Base de données | **PGlite** (en processus) | Testcontainers | Pas de Docker requis sur le runner |

### 2.11 Authentification

| Option | Adéq. ×3 | Maîtrise ×2 | IA ×2 | Test Win ×2 | Licence | Maturité | Total |
|---|---|---|---|---|---|---|---|
| **Better Auth (bibliothèque, auto-hébergée)** | 5 | 4 | 4 | 5 | 5 | 4 | **50** |
| Sessions maison (modèle « Lucia ») | 4 | 2 | 4 | 5 | 5 | 3 | 42 |
| Auth.js | 3 | 3 | 4 | 4 | 5 | 4 | 40 |
| Clerk / Supabase Auth (SaaS) | 3 | 5 | 4 | 3 | 2 | 5 | 40 |
| Keycloak | 3 | 1 | 3 | 2 | 5 | 5 | 31 |

Better Auth tourne dans le processus Fastify. Il stocke ses données dans PostgreSQL via l'adaptateur Drizzle (compatible
drizzle-orm 0.45). Il couvre email + mot de passe, la vérification d'email, la réinitialisation, des sessions révocables, la limitation
de débit et un plugin `bearer` pour le desktop ; le 2FA (optionnel dans le plan sécurité) s'ajoute par plugin. Le hachage par défaut est scrypt
(conforme aux recommandations OWASP). Il remplace le « JWT 15 min / 7 j + bcrypt » du plan 2026 :
des sessions en base sont révocables, sans liste noire de jetons à gérer. Better Auth est encapsulé dans le module `identity`
de l'API ; aucun autre module ne l'importe.

### 2.12 Déploiement de la bêta

| Option | Adéq. ×3 | Maîtrise ×2 | IA ×2 | Test Win ×2 | Licence | Maturité | Total |
|---|---|---|---|---|---|---|---|
| **VPS OVHcloud (France) + Docker Compose + Caddy** | 4 | 4 | 5 | 4 | 5 | 5 | **48** |
| PaaS Clever Cloud (FR) | 4 | 4 | 3 | 3 | 4 | 4 | 40 |
| Scaleway Serverless Containers + base managée | 3 | 3 | 3 | 3 | 4 | 4 | 35 |

- Tranche la contradiction C09 (Q3) : **un seul fournisseur, OVHcloud, en France**, cité par la majorité des
  sources (diapo 15, Workshop). Le VPS unique est accepté en MVP par le plan de résilience. Docker Compose est déjà
  connu de l'équipe. Caddy gère le TLS automatique (Let's Encrypt) et HSTS.
- Le serverless gère mal les WebSockets longues (collaboration). Un PaaS est plus simple à exploiter mais moins
  transparent pour des agents (configuration hors dépôt).
- **Desktop** : GitHub Releases + `electron-updater`. Bêta sur **Windows x64 (installeur NSIS)** et **Linux (AppImage)**.
  macOS est hors bêta (compte Apple Developer et notarisation requis) sauf demande d'un testeur, par une nouvelle DEC.
  La signature de code Windows fait l'objet du ticket #9 ; sans signature, SmartScreen affiche un avertissement et
  **le web reste le canal principal des testeurs**.

### 2.13 Réévaluation des choix de 2026 (E5)

| Élément du plan 2026 | Verdict bêta | Raison | Réévaluer quand |
|---|---|---|---|
| Microservices + orchestrateur | **Non** : monolithe modulaire | Une petite équipe et un seul déploiement ; les modules ont des frontières internes (dependency-cruiser) pour une extraction future | Charge ou équipe ×3 |
| Message broker (RabbitMQ/Redis) | **Non** | Aucun flux asynchrone inter-services ; les tâches planifiées (purge RGPD, relances) passent par croner en processus, de façon idempotente | Jobs longs ou multi-instances |
| Elasticsearch | **Non** : PostgreSQL | Catalogue limité (D32, F30 après bêta) | > 100 000 références ou recherche à facettes avancée |
| Go (scrapper) | **Non** en bêta | La collecte automatique est hors bêta (F30) ; le scrapper Icecat reste dans le dépôt `ASIT-web-scrapper`. Après la bêta, il pourra alimenter un point d'import du catalogue via son contrat `products` | Ouverture de F30 |
| Redis (cache) | **Non** | Aucun besoin mesuré | Mesure de latence |

### 2.14 Bibliothèques d'import et d'export

| Format | Bibliothèque | Licence | Où |
|---|---|---|---|
| CSV (import F03, export F18) | papaparse | MIT | `packages/importers`, `packages/exporters` |
| XLSX import (F03) | read-excel-file | MIT | `packages/importers` |
| XLSX export (F15) | write-excel-file | MIT | `packages/exporters` |
| SVG / PNG (F16) | moteur SVG maison (pur TS) ; PNG = rastérisation du SVG via `OffscreenCanvas` / `<canvas>` | — | `packages/exporters` |
| PPTX (F16) | pptxgenjs (formes natives) | MIT | `packages/exporters` |
| PDF (F16) | jsPDF + svg2pdf.js | MIT | `packages/exporters` |
| JSON (F18) | sérialisation du domaine, versionnée | — | `packages/exporters` |

exceljs (dernière version en 2023) et pdf-lib (2021) sont écartés car peu maintenus. La version npm de SheetJS est
obsolète (failles connues). Toutes les conversions s'exécutent **côté client**, à l'identique dans le navigateur et dans Electron.
Seul l'enregistrement du fichier diffère, via le port `FileSaver`.

---

## 3. Architecture logicielle

### 3.1 Vue d'ensemble

```mermaid
flowchart LR
  subgraph Client["Client (navigateur OU renderer Electron) — même code"]
    UI["ui-react<br/>(remplaçable)"] --> P["presenters<br/>(view-models headless)"]
    P --> A["application<br/>(cas d'usage + ports)"]
    A --> D["domain<br/>(pur)"]
    CI["client-infra / importers / exporters / diagram-sync<br/>(adaptateurs)"] -.implémente.-> A
    PW["platform-web"] -.implémente.-> A
    PD["platform-desktop"] -.implémente.-> A
  end
  subgraph Desktop["Electron main (Node)"]
    M["main + preload<br/>(IPC typé, safeStorage, dialogues fichiers, mises à jour)"]
  end
  PD <-->|IPC validé par Zod| M
  subgraph Server["apps/api — monolithe Fastify (Node 24)"]
    H["HTTP /api/v1<br/>(contrats Zod)"] --> UC["modules : cas d'usage serveur"]
    WS["Hocuspocus<br/>/collab (WebSocket)"] --> UC
    UC --> DS["domain (partagé)"]
    UC --> R["adaptateurs : Drizzle, Better Auth, mail, croner"]
  end
  CI -->|HTTPS REST| H
  CI -->|WSS Yjs| WS
  R --> PG[("PostgreSQL 19")]
```

### 3.2 Couches et responsabilités

| Couche | Paquets | Contient | Interdit |
|---|---|---|---|
| **Domaine** | `packages/domain` | Types et règles purs : `Diagram`, `Node`, `Link`, `Zone`, `Version`, `ValidationStatus`, `BillOfMaterials`, `Result<T, E>`, fonctions `diffDiagrams`, `checkCompleteness`, `buildBillOfMaterials`, `mapImportColumns` | Toute dépendance npm, toute E/S, `Date.now()`, `Math.random()` (passer par des ports) |
| **Contrats** | `packages/contracts` | Schémas Zod des requêtes et réponses REST, des messages IPC desktop et des événements de télémétrie ; types inférés | Logique métier |
| **Application (client)** | `packages/application` | Cas d'usage côté utilisateur (`ImportInventory`, `AddFlow`, `RequestValidation`, `FreezeVersion`, `ExportBillOfMaterials`…) et **ports** (interfaces) : `ProjectGateway`, `DiagramDocument`, `PresenceChannel`, `FileSaver`, `FilePicker`, `LayoutEngine`, `Exporter`, `Telemetry`, `Clock`, `IdGenerator`, `KeyValueStore`, `AuthSession` | Imports d'adaptateurs, de `contracts`, de React, du DOM, d'Electron |
| **Présentation headless** | `packages/presenters` | **View-models** : état d'écran (`Snapshot`), intentions (méthodes), messages sous forme de codes ; aucun rendu | React, DOM, CSS, textes affichés |
| **UI** | `packages/ui-react` | Écrans E01-E07, composants shadcn/ui, routeur, intégration React Flow, textes français (`messages.fr.ts`), hooks `useViewModel` | Imports de `domain`, `application`, adaptateurs, `contracts` (sauf via `presenters`) |
| **Jetons de design** | `packages/design-tokens` | Couleurs, typo, espacements de `DESIGN.md` (D37) en TS, puis variables CSS et thème Tailwind générés | Composants |
| **Adaptateurs client** | `packages/client-infra`, `packages/diagram-sync`, `packages/importers`, `packages/exporters`, `packages/platform-web`, `packages/platform-desktop` | Implémentations des ports : HTTP (`fetch` + contrats), Yjs/Hocuspocus, elkjs, formats de fichiers, stockage navigateur, pont IPC | Imports de `presenters` ou `ui-*` |
| **Racines de composition** | `apps/web`, `apps/desktop/src/renderer` | Création des adaptateurs, injection dans les cas d'usage et les view-models, montage de l'UI | Logique métier |
| **Serveur** | `apps/api` | Modules (`identity`, `projects`, `diagrams`, `collaboration`, `validation`, `catalog`, `feedback`, `telemetry`, `privacy`, `admin`), chacun en `use-cases/`, `ports/`, `adapters/`, `http/` | Imports de paquets client (`application`, `presenters`, `ui-*`, `platform-*`) |
| **Desktop natif** | `apps/desktop/src/main`, `apps/desktop/src/preload` | Fenêtre, protocole `app://`, IPC, `safeStorage`, dialogues, mises à jour | Logique métier, accès réseau à l'API (le renderer s'en charge) |

### 3.3 View-models headless : ce qui rend l'UI remplaçable

Principe : **toute décision d'interface qui n'est pas du rendu vit dans un view-model.** Cela couvre ce qui est affiché,
activé ou en erreur, l'élément sélectionné, l'étape du parcours et la réaction à une action. L'UI se contente de lire un instantané,
de le dessiner et d'appeler des méthodes d'intention.

Contrat commun (dans `packages/presenters/src/core/view-model.ts`), sans aucune bibliothèque :

```ts
export interface ReadableViewModel<S> {
  getSnapshot(): S;                         // instantané immuable (même référence tant que rien ne change)
  subscribe(listener: () => void): () => void;
}

export abstract class ViewModel<S> implements ReadableViewModel<S> {
  #state: S;
  #listeners = new Set<() => void>();
  protected constructor(initial: S) { this.#state = initial; }
  getSnapshot(): S { return this.#state; }
  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }
  protected setState(next: S): void {
    if (next === this.#state) return;
    this.#state = next;
    for (const l of this.#listeners) l();
  }
  dispose(): void { this.#listeners.clear(); }
}
```

Exemple (étape 3 « Compléter », F06) :

```ts
export type CompletenessSnapshot = {
  status: 'loading' | 'ready' | 'error';
  issues: ReadonlyArray<{ nodeId: string; code: 'NO_RELATION' | 'NO_HOST' | 'MISSING_PROTOCOL' }>;
  selectedNodeId: string | null;
  canAddFlow: boolean;
  errorCode: string | null;               // l'UI traduit le code en texte français
};

export class CompletenessViewModel extends ViewModel<CompletenessSnapshot> {
  constructor(private readonly deps: { document: DiagramDocument; addFlow: AddFlow }) { /* … */ }
  selectIssue(nodeId: string): void { /* … */ }
  async addFlow(fromId: string, toId: string, protocol: string): Promise<void> { /* … */ }
}
```

Liaison React (seul endroit où React touche un view-model), dans `packages/ui-react/src/bindings/use-view-model.ts` :

```ts
export const useViewModel = <S,>(vm: ReadableViewModel<S>): S =>
  useSyncExternalStore((l) => vm.subscribe(l), () => vm.getSnapshot());
```

Le contrat `getSnapshot` / `subscribe` s'adapte en une ligne à Vue (`shallowRef` + `subscribe`), Svelte (contrat de
store) ou Solid.

**Conséquences vérifiables** :
1. Les critères d'acceptation des user stories se testent **au niveau des view-models**, en Node, sans DOM ni navigateur
   (Vitest, environnement `node`), avec les faux adaptateurs de `packages/test-kit`.
2. Remplacer l'UI revient à créer `packages/ui-<nouveau>`, qui ne dépend que de `presenters` et `design-tokens`, puis à changer
   l'import de montage dans `apps/web/src/main.ts` et `apps/desktop/src/renderer/main.ts`. **Aucun fichier de `domain`,
   `application`, des adaptateurs ni de `apps/api` ne change.** La règle `ui-isolation` (§4) le garantit.
3. Les textes français sont dans l'UI ; les view-models n'émettent que des codes. Une refonte de wording ne touche donc que l'UI.
4. Les jetons de design (`design-tokens`) sont la source unique des couleurs et typographies. Les maquettes v2/v3 se reportent
   en modifiant ces jetons et les composants, ce qui permet la comparaison côte à côte exigée (G p. 10).

### 3.4 Flux de données

**Édition collaborative (ex. ajouter un flux, étape 3)** :

```mermaid
sequenceDiagram
  actor U as Utilisateur
  participant UI as ui-react
  participant VM as CompletenessViewModel
  participant UC as AddFlow (cas d'usage)
  participant DOC as DiagramDocument (port)
  participant Y as YjsDiagramDocument (diagram-sync)
  participant HP as Hocuspocus (apps/api)
  participant DB as PostgreSQL
  U->>UI: clic « Ajouter un flux »
  UI->>VM: addFlow(from, to, "AMQP")
  VM->>UC: execute({from, to, protocol})
  UC->>UC: règles du domaine (Link valide ? doublon ?)
  UC->>DOC: apply(LinkAdded)
  DOC->>Y: transaction Yjs (Y.Map links)
  Y-->>HP: mise à jour binaire (WSS)
  HP-->>HP: onAuthenticate / droits d'écriture
  HP->>DB: onStoreDocument (debounce) : état Yjs + instantané JSON
  Y-->>DOC: observe → Diagram (objet du domaine)
  DOC-->>VM: onChange(diagram)
  VM-->>UI: nouveau snapshot (issues recalculées)
  Note over HP: les autres clients reçoivent la même mise à jour<br/>et leur VM se recalcule
```

- **Lecture** : l'adaptateur `YjsDiagramDocument` traduit le document Yjs en objet `Diagram` du domaine (codec dans
  `packages/diagram-sync`, partagé avec le serveur). Le domaine ne voit jamais Yjs.
- **Persistance** : `diagram_documents.state` (bytea, état Yjs) + `diagrams.snapshot` (JSONB, calculé par le serveur
  avec le même codec). Ce dernier sert aux requêtes serveur : liste des composants, exports, administration.
- **Versions** (F09, F17) : `POST /api/v1/diagrams/:id/versions`. Le serveur lit l'état courant, le décode et enregistre un
  instantané JSON immuable (`diagram_versions`, `frozen=true` pour une version figée). Une cible se crée par
  copie d'une version (F10).
- **Différences** (F10) : `diffDiagrams(before, after)` (domaine pur) produit `added | removed | modified` par élément.
  L'UI les représente par icône + libellé + trait, jamais par la couleur seule.
- **Mode dégradé** : si la collaboration est désactivée (variable `COLLAB_ENABLED=false`), un adaptateur
  `RestDiagramDocument` implémente le même port par enregistrement REST. Cela couvre le niveau (a) de Q2 sans toucher au reste.
- **Opérations serveur** (validation, liens externes, versions, catalogue, retours) : la requête passe par le `HttpProjectGateway`
  (adaptateur client) vers `/api/v1`. Côté serveur, elle est validée par Zod (contrat), autorisée dans le cas d'usage, puis passe
  par le dépôt Drizzle.

### 3.5 Modules serveur et modèle de données initial

| Module | Rôle | Tables principales |
|---|---|---|
| `identity` | Comptes, sessions (Better Auth), rôles globaux (`user`, `admin`) | `user`, `session`, `account`, `verification` (schéma Better Auth) |
| `projects` | Dossiers, projets, membres, invitations, rôles projet (`owner`, `editor`, `viewer`) (F02, F23) | `folders`, `projects`, `project_members`, `invitations` |
| `diagrams` | Schémas (existant, cibles), versions, figement, instantanés (F04, F09, F10, F17) | `diagrams`, `diagram_versions` |
| `collaboration` | Hocuspocus : authentification, persistance de l'état Yjs, présence (F11) | `diagram_documents` |
| `validation` | Demandes de validation par équipe, statuts par élément, réserves, relances, liens externes signés (F07, F08, F24) | `validation_requests`, `validation_items`, `confirmation_links` (jeton haché, expiration à 7 jours) |
| `comments` | Commentaires ancrés sur un élément (F12) | `comments` |
| `catalog` | Références et prix datés et sourcés, recherche (F13, F14) | `catalog_items`, `catalog_prices` (`source`, `observed_at`) |
| `feedback` | Retours intégrés (F19) ; l'id sert de « retour d'origine » | `feedback` |
| `telemetry` | Événements d'usage (F20), export figé | `usage_events` |
| `beta` | Testeurs : canal, date d'entrée, conformité à la cible, relances tracées (F21) | `beta_testers`, `beta_reminders` |
| `privacy` | Export et suppression de compte, purge des données expirées (F25) | — (opère sur les autres modules via leurs ports) |

L'arbre complet du schéma (colonnes) est livré par les tickets qui créent chaque module. Conventions : tables en `snake_case`
au pluriel, clé `id uuid` (v7), `created_at` / `updated_at` en `timestamptz`, et clés étrangères avec `on delete` explicite.

Le diagramme du domaine (stocké en JSON) : `Diagram { id, kind: 'existing' | 'target', nodes, links, zones }`. Un `Node`
contient `{ id, type (server, switch, router, firewall, storage, database, middleware, application, cloud-service, …),
label, attributes, catalogRef?, zoneId?, position }`. Un `Link` contient `{ id, from, to, protocol?, label? }` et une `Zone`
`{ id, label, kind: 'site' | 'cloud' | 'network', parentId? }`. Le format porte un champ `schemaVersion` et ses migrations
sont des fonctions pures du domaine.

### 3.6 Frontière web / desktop

Le renderer desktop est **la même application** que le web, compilée avec d'autres adaptateurs de plateforme. Ce qui
diffère :

| Préoccupation | Port | Web (`platform-web`) | Desktop (`platform-desktop` + `apps/desktop`) |
|---|---|---|---|
| Session | `AuthSession` | Cookie httpOnly `SameSite=Lax`, même origine que l'API | Jeton bearer (plugin Better Auth) chiffré par `safeStorage` dans le processus main, transmis par IPC |
| URL de l'API | config | Relative (`/api/v1`, même origine) | Absolue, configurée au build (`ASIT_API_URL`) |
| Enregistrer un export | `FileSaver` | Téléchargement (`Blob`), ou File System Access si disponible | Dialogue natif (`dialog.showSaveDialog`) via IPC `files:save` |
| Ouvrir un fichier à importer | `FilePicker` | `<input type="file">` | Dialogue natif via IPC `files:open` (octets renvoyés au renderer) |
| Préférences locales | `KeyValueStore` | `localStorage` | `localStorage` de l'origine `app://asit` (identique) |
| Mises à jour | — | Redéploiement | `electron-updater` + contrôle `GET /api/v1/meta` → `minClientVersion` ; client trop ancien → écran de mise à jour |
| Hors-ligne | — | Aucun (bêta) | Aucun en bêta ; prévu par un futur adaptateur local de `ProjectGateway`/`DiagramDocument` (y-indexeddb ou PGlite dans le main), sans toucher au cœur |
| Télémétrie | `Telemetry` | `platform: "web"` | `platform: "desktop"`, version de l'app |

**IPC desktop** : le preload expose `window.asitDesktop` (via `contextBridge`) avec une liste fermée de méthodes. Chaque
canal a un schéma Zod dans `packages/contracts/src/ipc/`, validé dans le main. Le renderer ne reçoit jamais Node ni
`ipcRenderer` brut.

### 3.7 Sécurité

| Risque (OWASP) | Mesure | Où |
|---|---|---|
| Contrôle d'accès (IDOR) | Chaque cas d'usage serveur vérifie l'appartenance et le rôle projet ; tests d'autorisation obligatoires par route ; identifiants UUID v7 | `apps/api/src/modules/*/use-cases` |
| Injection | Requêtes Drizzle paramétrées ; validation Zod à l'entrée (HTTP, IPC, WebSocket) | contrats |
| Authentification | Better Auth : scrypt, sessions révocables, vérification d'email, limitation de débit des connexions ; 2FA optionnel après bêta | module `identity` |
| CSRF | Cookie `SameSite=Lax` + contrôle de l'en-tête `Origin` (Better Auth `trustedOrigins`) ; les routes mutantes refusent les origines inconnues | `apps/api` |
| XSS | React échappe par défaut ; CSP stricte via `@fastify/helmet` (`script-src 'self'`) ; pas de `dangerouslySetInnerHTML` (règle ESLint) | `apps/api`, `ui-react` |
| Liens externes (F08) | Jeton aléatoire de 256 bits, stocké **haché** (SHA-256), portée limitée à une demande de validation, expiration à 7 jours, révocable, débit limité | module `validation` |
| Transport | TLS 1.3 + HSTS par Caddy ; WebSocket en `wss` seulement | `deploy/` |
| Fichiers importés | Analyse côté client ; taille max 10 Mo ; seuls CSV et XLSX sont acceptés ; aucune exécution de formules | `packages/importers` |
| Electron | `contextIsolation`, `sandbox`, `nodeIntegration: false`, `webSecurity` actif, CSP, protocole `app://` (pas `file://`), `setWindowOpenHandler` → refus + ouverture externe sur liste blanche, blocage de `will-navigate`, fuses (`RunAsNode` off, `OnlyLoadAppFromAsar` on), IPC à liste fermée validée par Zod | `apps/desktop` |
| Dépendances | Dependabot + `pnpm audit --prod` en CI (A4) ; lockfile commité | CI |
| Secrets | Jamais dans le dépôt : `.env` ignoré, `.env.example` sans valeurs ; secrets de déploiement dans les *Environments* GitHub | CI, `deploy/` |

### 3.8 RGPD

- **Hébergement** : OVHcloud, en France. DPA du fournisseur signé avant l'ouverture de la bêta. Envoi d'emails par un
  prestataire UE via SMTP (adaptateur `nodemailer` ; prestataire choisi lors du ticket « emails », contrainte : UE).
- **Minimisation** : compte = email, nom affiché, hash du mot de passe. Les journaux ne contiennent pas l'IP complète
  (dernier octet masqué). La télémétrie est rattachée à l'id utilisateur, sans contenu de schéma ni texte libre.
- **Information et consentement** : charte de bêta acceptée à l'inscription. Elle annonce les mesures d'usage nominatives,
  leur finalité (exigence de la Track), la durée et les droits. Les événements ne sont émis qu'après acceptation. Seul un cookie
  technique de session est posé, sans traceur tiers, donc pas de bandeau cookies.
- **Conservation** : comptes inactifs 24 mois, journaux 12 mois, événements d'usage jusqu'à la fin de l'export figé de la
  bêta + 12 mois. La purge passe par une tâche croner quotidienne idempotente (module `privacy`).
- **Droits en self-service (F25)** : export JSON de toutes les données de l'utilisateur ; suppression du compte (les
  projets dont il est seul propriétaire sont supprimés, après avertissement).
- **Dépôt public** : seules des données fictives (« Groupe Norvane ») figurent dans les fixtures, les seeds et les captures.
  Aucun nom de testeur ni d'entretien (Q19).
- **Registre des traitements** : `docs/rgpd/REGISTRE.md`, à créer par le ticket RGPD du backlog (A5).

### 3.9 Observabilité minimale et recueil des retours bêta

| Besoin | Solution |
|---|---|
| Journaux applicatifs | `pino` (logger natif de Fastify), JSON sur stdout, rotation par le pilote Docker `local`, 12 mois max ; id de requête corrélé |
| Erreurs client | Capturées par la couche `Telemetry` (événement `client_error` : message, pile tronquée, version, plateforme) → `usage_events` ; pas de SaaS d'erreurs en bêta |
| Santé | `GET /api/v1/health` (BDD joignable, version) ; sonde externe Uptime Robot (plan de résilience) |
| Mesures d'usage (F20) | `POST /api/v1/telemetry/events` par lots, schéma Zod fermé : `session_started`, `step_reached` (étapes 0-7 du parcours S1), `feature_used`, `export_done`, `feedback_sent`, `client_error`. Chaque événement porte `userId`, `appVersion`, `platform` et `occurredAt` |
| Inactivité | Requête « dernier événement par testeur » ; liste des inactifs depuis N jours, exportable (CSV) pour la relance tracée (`beta_reminders`) |
| Retours (F19) | Bouton « Donner mon avis » permanent : formulaire (note, texte, capture facultative). Rattaché au testeur, à l'étape courante et à la version. L'id `FB-<n>` sert de « retour d'origine » dans le tableau modification ↔ retour |
| Export figé | Commande `pnpm --filter @asit/api beta:export` → CSV horodatés (testeurs, événements, retours) + somme SHA-256, archivés hors dépôt |
| Version | `appVersion` = version sémantique + SHA court, affichée dans l'UI et jointe à chaque événement et retour |

### 3.10 Objectifs de charge et de performance (Q11)

Les volumes réels sont inconnus (A1). Objectifs **explicites** pour la bêta, avec une marge d'un facteur 3 sur le jeu fictif
multiplié par 20 :

| Objectif | Valeur | Vérification |
|---|---|---|
| Comptes | ≥ 60 (20 testeurs + équipe + marge) | Seed de charge |
| Utilisateurs simultanés | 20 ; 5 éditeurs simultanés sur un même schéma | Test d'intégration Hocuspocus à 5 clients |
| Taille d'un schéma | **300 nœuds / 500 liens** fluides (≥ 30 images/s en déplacement sur un portable de 2020) ; marge de conception de 1 000 nœuds | Scénario Playwright sur un schéma généré, mesure du temps d'ouverture (< 2 s) |
| Calculs du domaine | `diffDiagrams`, `checkCompleteness`, `buildBillOfMaterials` sur 1 000 nœuds en < 50 ms | `vitest bench` |
| Import | CSV/XLSX de 1 000 lignes : schéma généré en < 3 s | Test d'intégration `importers` + `LayoutEngine` |
| Recherche catalogue | < 50 ms au p95 sur 5 000 références | Test d'intégration PGlite (indicatif) + mesure en bêta |
| Disponibilité | Heures ouvrées ; RPO 24 h (sauvegarde quotidienne), RTO 4 h | Procédure de restauration testée une fois avant le 01/03/2027 |

### 3.11 Compatibilité client / serveur

- API versionnée `/api/v1`. Un changement incompatible → `/api/v2` ou un champ optionnel ; les contrats Zod sont la source unique.
- `GET /api/v1/meta` → `{ version, minClientVersion }`. Le desktop refuse de travailler sous `minClientVersion` et propose
  la mise à jour. Le web est toujours à jour, puisqu'il est servi par la même image.
- Le format du document Yjs et l'instantané JSON portent `schemaVersion` ; le codec migre les anciennes versions.

---

## 4. Règles de dépendances (contrôlées en CI)

Deux verrous complémentaires :
1. **pnpm strict** : un paquet ne peut importer que ce qu'il déclare dans son `package.json`. Les dépendances internes autorisées
   sont listées ci-dessous.
2. **dependency-cruiser** (`.dependency-cruiser.cjs` à la racine, commande `pnpm lint:arch`, incluse dans `pnpm lint`
   et dans la CI). Il échoue sur toute violation, y compris les imports de types.

| Paquet | Peut dépendre de (interne) | Externes notables autorisés |
|---|---|---|
| `domain` | — | **aucun** |
| `contracts` | `domain` (types seulement) | `zod` |
| `application` | `domain` | — |
| `presenters` | `application`, `domain` | — |
| `design-tokens` | — | — |
| `ui-react` | `presenters`, `design-tokens` | `react`, `react-dom`, `react-router`, `@xyflow/react`, Radix, `tailwindcss`… |
| `diagram-sync` | `domain` | `yjs` |
| `client-infra` | `application`, `domain`, `contracts`, `diagram-sync` | `@hocuspocus/provider`, `elkjs` |
| `importers`, `exporters` | `application`, `domain` | bibliothèques du §2.14 |
| `platform-web` | `application`, `domain` | API navigateur |
| `platform-desktop` | `application`, `domain`, `contracts` | — (utilise `window.asitDesktop`) |
| `test-kit` | `application`, `domain`, `contracts` | — |
| `apps/web` | tous les paquets client + `ui-react` | `vite` |
| `apps/desktop` (renderer) | idem `apps/web` mais `platform-desktop` au lieu de `platform-web` | — |
| `apps/desktop` (main, preload) | `contracts` | `electron`, `electron-updater` |
| `apps/api` | `domain`, `contracts`, `diagram-sync` | `fastify`, `drizzle-orm`, `better-auth`, `@hocuspocus/server`… |

Règles dependency-cruiser (noms à reprendre tels quels par A4) :

| Règle | Interdit |
|---|---|
| `domain-is-pure` | `packages/domain` → tout autre paquet interne ou tout module npm ou Node (`fs`, `crypto`…) |
| `application-only-domain` | `packages/application` → autre chose que `packages/domain` |
| `presenters-headless` | `packages/presenters` → `react*`, `ui-*`, `platform-*`, `client-infra`, `importers`, `exporters`, `diagram-sync`, `contracts` |
| `ui-isolation` | `packages/ui-*` → `domain`, `application`, `contracts`, `client-infra`, `diagram-sync`, `importers`, `exporters`, `platform-*` |
| `nobody-imports-ui` | tout fichier hors `apps/web/src/main.*` et `apps/desktop/src/renderer/main.*` → `packages/ui-*` |
| `adapters-not-upward` | `client-infra`, `diagram-sync`, `importers`, `exporters`, `platform-*` → `presenters`, `ui-*` |
| `no-react-outside-ui` | tout paquet hors `packages/ui-*` et `apps/web`, `apps/desktop/src/renderer` → `react`, `react-dom` |
| `api-server-only` | `apps/api` → paquets client (`application`, `presenters`, `ui-*`, `platform-*`, `client-infra`, `importers`, `exporters`) |
| `api-layers` | `apps/api/src/modules/*/use-cases` → `adapters/`, `http/`, `drizzle-orm`, `fastify`, `better-auth` |
| `api-modules-isolated` | `apps/api/src/modules/A/**` → `apps/api/src/modules/B/**` sauf `B/index.ts` (API publique du module) |
| `desktop-main-isolated` | `apps/desktop/src/main` et `preload` → `ui-*`, `presenters`, `application` |
| `no-circular` | tout cycle |
| `no-orphans` (avertissement) | fichiers non importés hors tests et points d'entrée |

**Test de remplaçabilité de l'UI** (A4 l'ajoute à la CI) : un paquet `packages/ui-probe` minimal. Il dépend uniquement de
`presenters` et monte un view-model en Node sans React (abonnement, intentions, assertions). Il compile et ses tests passent :
la preuve qu'une seconde UI se branche sans rien d'autre que `presenters`.

---

## 5. Arborescence cible

```
ASIT-v2/
├── apps/
│   ├── api/                      # Serveur Fastify (API REST + Hocuspocus + fichiers statiques du web en production)
│   │   ├── src/
│   │   │   ├── main.ts           # Racine de composition serveur (config, DB, modules, écoute)
│   │   │   ├── app.ts            # Fabrique buildApp(deps) → instance Fastify (utilisée par les tests via inject)
│   │   │   ├── config/           # Lecture et validation (Zod) des variables d'environnement
│   │   │   ├── platform/         # Briques techniques partagées : db (client Drizzle, pglite|postgres), auth (Better Auth),
│   │   │   │                     #   mail (nodemailer), scheduler (croner), logger
│   │   │   ├── db/schema/        # Schéma Drizzle, un fichier par module (projects.ts, diagrams.ts…)
│   │   │   └── modules/<module>/ # identity, projects, diagrams, collaboration, validation, comments, catalog,
│   │   │       ├── index.ts      #   feedback, telemetry, beta, privacy, admin — API publique du module
│   │   │       ├── use-cases/    #   Cas d'usage serveur (classes *UseCase), dépendent des ports
│   │   │       ├── ports/        #   Interfaces (ProjectRepository, Mailer…)
│   │   │       ├── adapters/     #   Implémentations Drizzle, mail…
│   │   │       └── http/         #   Routes Fastify (contrats Zod de @asit/contracts)
│   │   ├── drizzle/              # Migrations SQL générées et versionnées (jamais éditées après merge)
│   │   ├── scripts/              # seed (jeu fictif Groupe Norvane), beta-export, import catalogue CSV
│   │   └── test/                 # Helpers d'intégration (createTestApp avec PGlite, fabriques)
│   ├── web/                      # Racine de composition web (Vite) : adaptateurs web → VM → montage ui-react
│   │   ├── src/main.ts
│   │   ├── index.html
│   │   └── vite.config.ts
│   └── desktop/                  # Electron (electron-vite + electron-builder)
│       ├── src/main/             # Processus principal : fenêtre, protocole app://, IPC, safeStorage, mises à jour
│       ├── src/preload/          # contextBridge → window.asitDesktop (liste fermée)
│       ├── src/renderer/main.ts  # Racine de composition desktop (platform-desktop) → montage ui-react
│       ├── electron.vite.config.ts
│       └── electron-builder.yml
├── packages/
│   ├── domain/                   # @asit/domain — modèle et règles purs
│   ├── contracts/                # @asit/contracts — schémas Zod API, IPC, télémétrie
│   ├── application/              # @asit/application — cas d'usage client + ports
│   ├── presenters/               # @asit/presenters — view-models headless (un dossier par écran E01…E07 + transverses)
│   ├── design-tokens/            # @asit/design-tokens — jetons DESIGN.md → CSS variables + thème Tailwind
│   ├── ui-react/                 # @asit/ui-react — UI React remplaçable (screens/, components/, bindings/, i18n/)
│   ├── diagram-sync/             # @asit/diagram-sync — codec Yjs ↔ Diagram (client et serveur)
│   ├── client-infra/             # @asit/client-infra — HTTP gateway, YjsDiagramDocument, ElkLayoutEngine, HttpTelemetry
│   ├── importers/                # @asit/importers — CSV/XLSX → lignes normalisées
│   ├── exporters/                # @asit/exporters — SVG, PNG, XLSX, PPTX, PDF, JSON, CSV
│   ├── platform-web/             # @asit/platform-web — adaptateurs navigateur
│   ├── platform-desktop/         # @asit/platform-desktop — adaptateurs renderer vers window.asitDesktop
│   ├── test-kit/                 # @asit/test-kit — faux adaptateurs (InMemory*, FixedClock, SequentialIds), fixtures fictives
│   └── ui-probe/                 # @asit/ui-probe — preuve de remplaçabilité de l'UI (§4)
├── e2e/                          # @asit/e2e — Playwright
│   ├── web/                      # *.spec.ts du parcours S1 sur le web
│   ├── desktop/                  # *.spec.ts sur l'app Electron
│   ├── pages/                    # Page objects partagés web/desktop
│   └── playwright.config.ts      # Projets "web" et "desktop"
├── deploy/                       # docker-compose.beta.yml, Caddyfile, Dockerfile, scripts de sauvegarde/restauration
├── docs/
│   ├── analyse/                  # 01 analyse ASIT_docs, 02 audit prototype
│   ├── architecture/             # Ce document (+ schémas futurs)
│   ├── decisions/JOURNAL.md      # Journal des décisions
│   └── rgpd/                     # Registre des traitements, charte bêta (à venir)
├── scripts/ci/                   # Contrôles CI (journal des décisions, « code sans test »…)
├── .github/                      # Workflows, modèles d'issue et de PR
├── .dependency-cruiser.cjs
├── eslint.config.js
├── turbo.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── package.json                  # Scripts standard (§7) ; "packageManager": "pnpm@<version figée>"
├── CLAUDE.md / AGENTS.md
└── .env.example                  # Variables sans valeurs
```

Les paquets internes sont consommés **en source TypeScript** (`"exports": { ".": "./src/index.ts" }`), sans étape de build
propre : Vite, electron-vite et le bundler serveur (tsdown) compilent. C'est le motif « Just-in-time packages » de Turborepo.

### 5.1 Conventions de nommage

| Élément | Convention | Exemple |
|---|---|---|
| Paquets | `@asit/<kebab>` | `@asit/client-infra` |
| Fichiers | `kebab-case` ; suffixe de rôle | `add-flow.use-case.ts`, `project.repository.ts`, `drizzle-project.repository.ts`, `completeness.view-model.ts`, `completeness-panel.tsx` |
| Tests | à côté du code : `*.test.ts` (unitaire), `*.int.test.ts` (intégration) ; e2e : `e2e/<web|desktop>/*.spec.ts` ; bench : `*.bench.ts` | `diff-diagrams.test.ts` |
| Types, classes, composants | `PascalCase` | `AddFlowUseCase`, `CompletenessViewModel`, `CompletenessPanel` |
| Ports | nom du rôle, sans préfixe `I` | `DiagramDocument`, `ProjectRepository` |
| Adaptateurs | `<Techno><Port>` | `YjsDiagramDocument`, `DrizzleProjectRepository`, `HttpProjectGateway`, `InMemoryProjectRepository` |
| Fonctions, variables | `camelCase` ; booléens `is/has/can` | `canAddFlow` |
| Constantes | `UPPER_SNAKE_CASE` | `CONFIRMATION_LINK_TTL_DAYS` |
| Codes d'erreur | `UPPER_SNAKE_CASE`, union de chaînes | `'PROJECT_NOT_FOUND'` |
| Tables, colonnes SQL | `snake_case`, tables au pluriel | `diagram_versions.created_at` |
| Routes REST | `/api/v1/<ressources-au-pluriel>` en kebab-case | `POST /api/v1/projects/:projectId/validation-requests` |
| Canaux IPC | `<domaine>:<action>` | `files:save`, `auth:get-token` |
| Événements de télémétrie | `snake_case` | `step_reached` |
| Variables d'environnement | `UPPER_SNAKE_CASE`, préfixe `ASIT_` pour les variables du client | `DATABASE_URL`, `ASIT_API_URL` |
| Identifiants de données de test | `data-testid` en kebab-case, réservé aux e2e quand aucun rôle ARIA ne convient | `data-testid="node-srv-mq-01"` |

Erreurs attendues : `Result<T, E>` (union discriminée du domaine) ; exceptions seulement pour les bugs. Code TypeScript en mode
`strict` + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` ; ni `any` ni `!` non justifié (ESLint).

---

## 6. Stratégie de tests

### 6.1 Par couche

| Couche | Type | Outil | Emplacement | Ce qu'on teste | Seuil de couverture (lignes) |
|---|---|---|---|---|---|
| `domain` | Unitaire | Vitest (env `node`) | `packages/domain/src/**/*.test.ts` | Toutes les règles (diff, complétude, composants, import de colonnes), cas limites ; benchs | 90 % |
| `application` | Unitaire | Vitest + `test-kit` | `packages/application/src/**/*.test.ts` | Chaque cas d'usage avec faux ports : succès, erreurs, autorisation côté client | 85 % |
| `presenters` | Unitaire (**acceptation headless**) | Vitest (env `node`) + `test-kit` | `packages/presenters/src/**/*.test.ts` | Les **critères d'acceptation** des user stories : séquences intention → snapshot | 80 % |
| `diagram-sync` | Unitaire + intégration | Vitest + Yjs en mémoire | `packages/diagram-sync/src/**` | Aller-retour codec, fusion de deux éditions concurrentes | 80 % |
| `importers`, `exporters` | Unitaire | Vitest + fichiers fixtures fictifs | `packages/*/src/**`, `packages/*/fixtures/` | Analyse CSV/XLSX, snapshot SVG, structure XLSX/PPTX relue | 80 % |
| `client-infra`, `platform-*` | Intégration | Vitest + serveur API réel en processus (PGlite) | `*.int.test.ts` | Gateways HTTP contre la vraie API ; Yjs contre un vrai Hocuspocus | — |
| `apps/api` | Intégration | Vitest + `app.inject()` + PGlite (migrations appliquées) | `apps/api/src/modules/*/**/*.int.test.ts` | Chaque route : contrat, **autorisation (403/404 pour un non-membre)**, persistance, erreurs | 80 % sur `use-cases` |
| `apps/api` (collab) | Intégration | Vitest + Hocuspocus + clients Node | `modules/collaboration/*.int.test.ts` | Auth du WebSocket, persistance, 5 clients simultanés | — |
| `ui-react` | Composant (léger) | Vitest + Testing Library + jsdom | `packages/ui-react/src/**/*.test.tsx` | Rendu d'un snapshot donné, appels d'intention, rôles ARIA | — (volontairement non exigé) |
| `ui-probe` | Architecture | Vitest | `packages/ui-probe` | Une UI factice consomme les VM sans React | — |
| Architecture | Statique | dependency-cruiser | `.dependency-cruiser.cjs` | Règles §4 | — |
| E2E web | Bout en bout | Playwright (Chromium) + axe | `e2e/web/*.spec.ts` | Parcours S1 (étapes 0-7) sur le jeu fictif, accessibilité, session à deux (deux contextes de navigateur) | — |
| E2E desktop | Bout en bout | Playwright `_electron` | `e2e/desktop/*.spec.ts` | Démarrage, connexion, import par dialogue (simulé côté main), export via `files:save`, fermeture propre | — |
| Performance | Bench + scénario | `vitest bench`, Playwright | `*.bench.ts`, `e2e/web/perf.spec.ts` | Objectifs §3.10 (tendance, non bloquant au début) | — |

### 6.2 Déterminisme

- Temps et hasard injectés : ports `Clock` et `IdGenerator`. Dans les tests : `FixedClock` et `SequentialIds` (de `test-kit`).
- Aucune ressource réseau externe dans les tests. Mail : `InMemoryMailer`. Pas d'appel à Internet.
- Base : une instance PGlite **neuve par fichier de test**, migrations appliquées depuis `apps/api/drizzle/`. Tests parallèles
  et isolés.
- E2E : l'API démarre avec `DB_DRIVER=pglite` en mémoire, puis le seed du jeu fictif « Groupe Norvane » (15 éléments / 21 relations)
  est appliqué. Sélecteurs par rôle ARIA d'abord, `data-testid` sinon. Aucune attente fixe (`waitForTimeout` interdit par ESLint).
- Pas de snapshot d'image d'écran en bêta, car ils varient selon les machines. Les exports SVG sont, eux, comparés en texte.

### 6.3 « Chaque ticket livre ses tests »

- Une user story livre au minimum : les tests du domaine et des cas d'usage touchés, **les tests de view-model qui
  transcrivent ses critères d'acceptation**, les tests d'intégration des routes ajoutées (autorisation comprise), et un pas
  e2e si elle ajoute une étape du parcours S1.
- Un bug livre un test qui échoue avant le correctif.
- La CI refuse une PR qui modifie du code sans modifier de test (mécanisme A4). Les seuils de couverture du §6.1 sont bloquants
  sur `domain`, `application` et `presenters`.

### 6.4 Exécution en CI (indications pour A4)

| Job | Runner | Commandes |
|---|---|---|
| Contrôles légers (journal, format) | `ubuntu-latest` | `python3 scripts/ci/check_decision_ids.py …`, `pnpm format:check` |
| Qualité et tests | self-hosted Windows | `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test` |
| E2E | self-hosted Windows | `pnpm build`, `pnpm test:e2e` (web puis desktop) |
| Intégration sur vrai PostgreSQL (optionnel, nocturne et PR touchant `apps/api/drizzle/`) | `ubuntu-latest` + service `postgres:19` | `DB_DRIVER=postgres pnpm test:int` |
| Image et déploiement bêta | `ubuntu-latest` | build Docker → GHCR → SSH `docker compose pull && up -d` (environnement GitHub protégé) |
| Release desktop | self-hosted Windows (NSIS) + `ubuntu-latest` (AppImage) | `pnpm package:desktop` → GitHub Release |

Les PR issues de forks ne s'exécutent jamais sur le runner self-hosted (DEC-0005).

---

## 7. Commandes standard

A4 les implémente **sous ces noms exacts** dans le `package.json` racine (orchestration Turborepo). Toutes fonctionnent
sous Windows (git-bash, PowerShell) sans Docker.

| Commande | Effet |
|---|---|
| `pnpm install` | Installe tout le monorepo (lockfile figé en CI : `--frozen-lockfile`) |
| `pnpm dev` | Alias de `pnpm dev:web` |
| `pnpm dev:web` | API (port 3000, PGlite dans `.data/dev-db`, seed fictif si vide) + web Vite (port 5173, proxy `/api` et `/collab`) |
| `pnpm dev:api` | API seule |
| `pnpm dev:desktop` | API + Electron en mode développement (electron-vite, rechargement à chaud du renderer) |
| `pnpm build` | Compile `apps/api`, `apps/web` et `apps/desktop` (non empaqueté, utilisé par l'e2e desktop) |
| `pnpm package:desktop` | Installeur desktop pour l'OS courant (electron-builder : NSIS sous Windows, AppImage sous Linux) |
| `pnpm test` | Vitest : unitaires + intégration de tous les paquets |
| `pnpm test:unit` / `pnpm test:int` | Unitaires seuls (`*.test.ts`) / intégration seule (`*.int.test.ts`) |
| `pnpm test:coverage` | `pnpm test` avec couverture et seuils (§6.1) |
| `pnpm test:e2e` | `test:e2e:web` puis `test:e2e:desktop` (requiert `pnpm build`) |
| `pnpm test:e2e:web` / `pnpm test:e2e:desktop` | Projet Playwright `web` / `desktop` |
| `pnpm lint` | ESLint sur tout le dépôt + `lint:arch` |
| `pnpm lint:arch` | dependency-cruiser (règles §4) |
| `pnpm format` / `pnpm format:check` | Prettier écrit / vérifie |
| `pnpm typecheck` | `tsc --noEmit` de chaque paquet (via Turborepo) |
| `pnpm check` | `format:check` + `lint` + `typecheck` + `test` : à lancer avant toute PR |
| `pnpm db:generate` | Génère une migration SQL depuis le schéma Drizzle (`apps/api/drizzle/`) |
| `pnpm db:migrate` | Applique les migrations sur la base configurée (`DATABASE_URL` ou PGlite de dev) |
| `pnpm db:seed` | Charge le jeu fictif « Groupe Norvane » et un catalogue d'exemple |
| `pnpm db:reset` | Vide la base de dev PGlite, migre et réensemence |

Chaque paquet expose, s'il y a lieu, les scripts `test`, `test:unit`, `test:int`, `lint`, `typecheck` et `build`, agrégés par
Turborepo.

---

## 8. Environnements et déploiement de la bêta

```mermaid
flowchart TB
  subgraph Testeurs
    B["Navigateur<br/>(Chromium, Firefox, Edge récents)"]
    E["App desktop<br/>(Windows NSIS, Linux AppImage)"]
  end
  subgraph OVH["VPS OVHcloud — France (Docker Compose)"]
    C["Caddy<br/>TLS 1.3, HSTS, gzip"]
    APP["asit-app (image unique)<br/>Fastify : /api/v1, /collab (WSS), fichiers du web"]
    PG[("postgres:19<br/>volume persistant")]
    BK["sauvegarde quotidienne<br/>pg_dump chiffré"]
  end
  OS[("OVHcloud Object Storage<br/>8 semaines de rétention")]
  GH["GitHub Releases<br/>(desktop + latest.yml)"]
  B -->|HTTPS / WSS| C
  E -->|HTTPS / WSS| C
  E -->|electron-updater| GH
  C --> APP --> PG
  BK --> PG
  BK --> OS
```

| Environnement | Base | Données | Accès |
|---|---|---|---|
| `dev` (poste) | PGlite fichier `.data/dev-db` | Seed fictif | Local |
| `test` (CI) | PGlite en mémoire (et PostgreSQL 19 en job optionnel) | Fixtures et seed fictifs | CI |
| `beta` | PostgreSQL 19 (conteneur) | Testeurs : données fictives conseillées (E04) ; projet d'exemple F22 | `https://` (domaine à acheter par l'équipe ; ticket de déploiement A5) |

Rien de cette section n'est déployé par A3. A4 prépare le Dockerfile et le compose ; le déploiement réel est un ticket du
backlog (A5).

---

## 9. Conformité aux exigences

### Exigence 1 : web **et** desktop, maximum de code partagé
- **Réponse** : une seule SPA React, un seul cœur (`domain`, `application`, `presenters`, `client-infra`, `importers`,
  `exporters`, `diagram-sync`) et une seule UI (`ui-react`). Le renderer Electron est cette même application.
- **Ce qui diffère** : `platform-web` (environ 4 adaptateurs), `platform-desktop` (les mêmes ports via IPC) et `apps/desktop`
  (main, preload, packaging). Estimation : plus de 95 % du code client est commun.
- **Vérification** : un même jeu de page objects Playwright (`e2e/pages`) sert aux projets `web` et `desktop`.
- **Note** : l'exigence est tranchée par l'utilisateur (2026-12-16) et remplace le défaut Q1 d'A1 (DEC-0009).

### Exigence 2 : UI séparée et remplaçable intégralement
- **Réponse** : la logique d'écran vit dans les view-models headless (`presenters`), qui n'importent ni React ni le DOM. Les
  critères d'acceptation sont testés à ce niveau. Les textes sont dans l'UI et les jetons de design dans un paquet séparé.
- **Vérification automatique** :
  - pnpm strict : `ui-react` ne déclare que `presenters` et `design-tokens` ;
  - règles dependency-cruiser `ui-isolation`, `nobody-imports-ui`, `presenters-headless`, `no-react-outside-ui`
    (`pnpm lint:arch` en CI) ;
  - paquet `ui-probe` : une seconde « UI » minimale compile et teste les VM sans React.
- **Procédure de remplacement** : créer `packages/ui-<x>` et changer deux lignes de montage (`apps/web/src/main.ts` et
  `apps/desktop/src/renderer/main.ts`). La CI prouve que `domain`, `application`, les adaptateurs et `apps/api` sont intacts.

### Exigence 3 : développé par des agents IA
- **Réponse** : un seul langage (TypeScript strict) et des bibliothèques parmi les plus répandues (React, Vite, Fastify, Zod,
  Drizzle, Playwright, Vitest). Contrats Zod comme source unique des types d'échange ; erreurs par codes typés.
- **Pour les agents** :
  - une convention de fichiers stricte (§5.1) et une couche par dossier, ce qui permet de répondre à « où mettre ce code ? »
    sans hésitation ;
  - tests rapides et déterministes : unitaires en Node, base en processus, pas de service externe ;
  - une commande `pnpm check` unique avant PR ;
  - un document et un `CLAUDE.md` qui fixent les règles.

### Exigence 4 : testable sur le runner self-hosted Windows
- **Réponse** : unitaires et intégration (y compris PostgreSQL via PGlite et la collaboration via Hocuspocus en processus) et
  e2e web et desktop (Playwright) tournent sous Windows **sans Docker**. Les trois briques à risque ont été exécutées sur cette
  machine pendant le spike (§0).
- **Hors du runner** : le seul job qui exige Linux (rejeu sur un vrai PostgreSQL, image Docker) tourne sur `ubuntu-latest`,
  gratuit pour un dépôt public.

### Exigence 5 : bêta mars-mai 2027, petite équipe, pas de sur-ingénierie
- **Réponse** :
  - un monolithe modulaire, une base PostgreSQL, un VPS, une image Docker ;
  - microservices, broker, Elasticsearch, Go et Redis réévalués et **reportés** (§2.13) ;
  - l'export PDF passe après XLSX/PNG/SVG/PPTX (Q8), et le hors-ligne est hors bêta (Q10).
- **Ce qui reste coûteux et assumé** : la collaboration temps réel (Yjs), positionnement public D41, découplée par un port avec
  un mode dégradé REST. C'est aussi le principal risque de délai (§10).

---

## 10. Risques et points de réévaluation

| Risque | Effet | Mitigation | Déclencheur de réévaluation |
|---|---|---|---|
| Collaboration temps réel plus coûteuse que prévu | Retard au 15/02/2027 | Port `DiagramDocument` + mode REST (Q2 niveau a) ; spike Yjs fait | Si F11 n'est pas démontrable fin janvier 2027 → DEC pour livrer le niveau (a) |
| Performance de React Flow au-delà de 300 nœuds | Fluidité | Rendu des seuls éléments visibles, nœuds mémoïsés, bench dès le premier ticket éditeur | Échec de l'objectif §3.10 → étudier un rendu canvas dans `ui-react` seulement |
| API `_electron` de Playwright marquée expérimentale | E2E desktop cassés après une mise à jour | Versions figées ; repli WebdriverIO documenté | Casse non corrigée sous 1 semaine |
| Installeur Windows non signé | Testeurs bloqués par SmartScreen ou la DSI | Le web reste le canal principal ; ticket #9 (signature) | Avant l'ouverture de la bêta |
| PGlite ≠ PostgreSQL serveur sur un point précis | Bug en production | Même majeure (19) ; job optionnel sur vrai PostgreSQL | Toute divergence constatée → job rendu obligatoire |
| Better Auth (jeune, très actif) | Changement d'API | Encapsulé dans le module `identity` ; versions figées | Faille ou rupture majeure |
| VPS unique (SPOF) | Indisponibilité | Sauvegarde quotidienne, restauration testée, sonde | Disponibilité < 99 % en mars |
| TypeScript 6.0 bloqué par typescript-eslint | Dette | Passage à TS 7 par DEC quand le support arrive | Support de TS 7 annoncé |

---

## 11. Décisions associées

DEC-0009 (web + desktop, TypeScript, Node 24) · DEC-0010 (architecture hexagonale, view-models headless, contrôle des
dépendances) · DEC-0011 (Electron) · DEC-0012 (React + Vite SPA, Tailwind + shadcn/ui, jetons de design) · DEC-0013
(React Flow, elkjs, exports depuis le modèle) · DEC-0014 (Yjs + Hocuspocus) · DEC-0015 (monolithe Fastify, réévaluation
microservices, broker, ES, Go) · DEC-0016 (PostgreSQL 19 + Drizzle + PGlite) · DEC-0017 (recherche catalogue PostgreSQL) ·
DEC-0018 (Better Auth) · DEC-0019 (pnpm + Turborepo, ESLint, TypeScript 6.0) · DEC-0020 (Vitest + Playwright web et
desktop) · DEC-0021 (OVHcloud et distribution desktop) · DEC-0022 (observabilité et télémétrie internes) · DEC-0023
(import et export) · DEC-0024 (charge, mobile, hors-ligne) · DEC-0025 (autres règles par défaut d'A1 §9) · DEC-0026
(commandes standard).
