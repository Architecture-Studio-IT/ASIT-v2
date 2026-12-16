# CLAUDE.md — instructions pour les agents ASIT-v2

Ce fichier est lu par tout agent (Claude Code, autres) travaillant dans ce dépôt. `AGENTS.md` y renvoie.

## Projet ASIT
- ASIT (« Architect Studio IT ») : outil de conception d'architecture réseau / parc IT. L'utilisateur dessine
  son architecture, choisit du matériel réel dans un catalogue, le configure, estime le budget et exporte.
- Cible : projet de fin d'études Epitech (Track Solution, Tech 4, 2026/2027). Objectif actuel : une
  **version bêta-test** utilisable par une communauté de testeurs.
- Le dépôt est une refonte (`ASIT-v2`, `main` orpheline). Le prototype reste consultable en lecture seule sur la
  branche `legacy/prototype-dev` ; ne pas le considérer comme la base d'architecture.
- Analyse produit et architecture : `docs/analyse/` (à venir, produits par les tickets A1/A2/A3).
- Langues : documentation, tickets et journal en **français** ; code, identifiants, branches et commits en
  **anglais** (Conventional Commits : `feat:`, `fix:`, `docs:`, `test:`, `chore:`, `ci:`, `refactor:`).

## Autonomie totale
- Tu travailles seul à partir du ticket. Tu ne poses pas de question : si quelque chose est ambigu, tu tranches,
  tu justifies et tu notes la décision dans le journal (`docs/decisions/JOURNAL.md`).
- Lis le journal avant de décider quoi que ce soit : une décision active ne se contourne pas, elle se remplace
  par une nouvelle décision.
- Aucun secret en clair dans un fichier ou un commit.

## Workflow ticket OBLIGATOIRE
Dépôt : `Architecture-Studio-IT/ASIT-v2`. Project : « ASIT Orga », n°1 (organisation `Architecture-Studio-IT`).

1. **Trouver le ticket** avant toute tâche : `gh issue list -R Architecture-Studio-IT/ASIT-v2 --state all --search "<mots-clés>"`.
2. **S'il n'existe pas** — y compris quand un humain demande une tâche directement — le créer AVANT de commencer,
   avec le modèle user story (`.github/ISSUE_TEMPLATE/user_story.yml`) ou tâche (`task.yml`), un label `type:*`,
   et l'ajouter au Project :
   ```
   gh issue create -R Architecture-Studio-IT/ASIT-v2 --title "<titre>" --label type:story --body-file <fichier>
   gh project item-add 1 --owner Architecture-Studio-IT --url <url de l'issue>
   ```
   Toujours de vraies issues du dépôt : **jamais de draft issues**.
3. **Hors périmètre** : si le travail révèle autre chose que ce que dit le ticket, créer un NOUVEAU ticket
   (et le lier) plutôt que d'élargir le tien.
4. **Statuts** : `Backlog → Ready → In progress → In review → Done`. Passer à `In progress` au début,
   `In review` quand la PR est ouverte, `Done` après merge.
   ```
   gh project item-list 1 --owner Architecture-Studio-IT --format json -L 200   # retrouver l'id d'item (PVTI_…)
   gh project item-edit --id <PVTI_…> --project-id PVT_kwDOD8sV3c4BQjEu \
     --field-id PVTSSF_lADOD8sV3c4BQjEuzg-on0M --single-select-option-id <id option>
   ```
   Ids du Project n°1 (écrits en dur pour éviter de les redécouvrir) :
   | Élément | Id |
   |---|---|
   | Project | `PVT_kwDOD8sV3c4BQjEu` |
   | Champ Status | `PVTSSF_lADOD8sV3c4BQjEuzg-on0M` |
   | Status = Backlog | `f75ad846` |
   | Status = Ready | `61e4505c` |
   | Status = In progress | `47fc9ee4` |
   | Status = In review | `df73e18b` |
   | Status = Done | `98236657` |
   | Champ Priority | `PVTSSF_lADOD8sV3c4BQjEuzg-opHE` (P0 `79628723`, P1 `0a877460`, P2 `da944a9c`) |
   | Champ Size | `PVTSSF_lADOD8sV3c4BQjEuzg-opHI` (XS `6c6483d2`, S `f784b110`, M `7515a9f1`, L `817d0097`, XL `db339eb2`) |
   | Champs date | Start date `PVTF_lADOD8sV3c4BQjEuzg-opHQ`, Target date `PVTF_lADOD8sV3c4BQjEuzg-opHU`, Estimate `PVTF_lADOD8sV3c4BQjEuzg-opHM` |

   (Si besoin de les revérifier : `gh project field-list 1 --owner Architecture-Studio-IT --format json`.)
5. **Branche** : `<type>/<n°issue>-<slug>` (ex. `feat/42-export-pdf`), à partir de `main` à jour.
6. **PR** : modèle `.github/pull_request_template.md`, corps contenant `Closes #<n°>`. Merge **squash** par
   l'agent lui-même une fois les checks verts. Jamais de force-push sur `main`, jamais de réécriture
   d'historique partagé.
7. Le titre de la PR est un Conventional Commit en anglais.

## Tests
- Chaque ticket livre **ses propres tests** (unitaires, intégration, e2e selon la section « Tests attendus »).
- Une PR qui modifie du code sans modifier de test est refusée par la CI (job `ticket-hygiene`, DEC-0030).
- Ne jamais affirmer qu'une chose est vérifiée sans la sortie de la commande qui le prouve.

## Journal des décisions
- Fichier : `docs/decisions/JOURNAL.md` (format et règles en tête de fichier).
- Toute décision technique, d'organisation ou de périmètre est ajoutée en FIN de fichier : `DEC-NNNN`
  (max existant + 1, jamais réutilisé ni renuméroté), avec Date, Statut, Ticket, Contexte, Décision,
  Alternatives écartées, Conséquences.
- Jamais de suppression : on marque « Statut : Remplacée par DEC-XXXX » et on écrit une nouvelle décision.
- Contrôle CI : `python3 scripts/ci/check_decision_ids.py docs/decisions/JOURNAL.md`. Si ta PR entre en
  collision d'identifiant avec une PR mergée entre-temps, renumérote ta propre entrée (rebase) avant merge.

## Stack technique
Détail, comparatifs et justifications : `docs/architecture/STACK_ET_ARCHITECTURE.md` (décisions DEC-0009 à DEC-0026 du journal). Toute dérogation passe
par une nouvelle DEC.
- Langage : **TypeScript strict partout** (client, serveur, desktop, scripts), Node.js 24 LTS, TypeScript 6.0.
- Livraison : web (SPA) **et** desktop (Electron) à partir du même code et de la même UI.
- UI : React 19 + Vite + React Router, Tailwind CSS 4 + shadcn/ui, éditeur de schéma React Flow (`@xyflow/react`),
  disposition elkjs.
- Serveur : monolithe modulaire Fastify 5, API REST `/api/v1`, contrats Zod partagés ; collaboration Yjs + Hocuspocus.
- Données : PostgreSQL 19 + Drizzle ORM ; PGlite (Postgres en WASM) pour les tests et le dev, sans Docker.
- Auth : Better Auth (sessions en base). Monorepo : pnpm workspaces + Turborepo.
- Qualité : ESLint + Prettier, dependency-cruiser ; tests Vitest, Playwright (web et desktop), axe-core.
- Bêta : VPS OVHcloud (France) + Docker Compose (Caddy, app, PostgreSQL). Pas de microservice, broker, Go ni
  Elasticsearch en bêta.

## Architecture
Hexagonale, détail dans `docs/architecture/STACK_ET_ARCHITECTURE.md` §3 et §4 :
`domain` (pur) → `application` (cas d'usage + ports) → `presenters` (view-models headless) → `ui-*` (remplaçable) ;
les adaptateurs (`client-infra`, `diagram-sync`, `importers`, `exporters`, `platform-web`, `platform-desktop`)
implémentent les ports à la périphérie ; `apps/api` est le serveur ; `apps/web` et `apps/desktop` sont les racines
de composition.

**Règle d'or : l'UI est remplaçable intégralement.** Toute décision d'interface qui n'est pas du rendu (ce qui est
affiché, activé, en erreur, sélectionné, l'étape du parcours) vit dans un view-model de `packages/presenters`
(contrat `getSnapshot()` / `subscribe()`), sans React, DOM ni CSS. Les view-models n'émettent que des **codes** ;
les textes français sont dans `ui-react`. `ui-react` ne dépend que de `presenters` et `design-tokens`, et seuls
`apps/web/src/main.*` et `apps/desktop/src/renderer/main.*` importent une UI. Les critères d'acceptation se testent
au niveau des view-models, en Node.

Autres règles : `domain` n'a aucune dépendance (ni E/S, ni `Date.now()`, ni `Math.random()`) ; le serveur n'importe
aucun paquet client ; les modules de `apps/api` ne communiquent que par leur `index.ts` ; erreurs attendues en
`Result<T, E>`. Les règles sont vérifiées par `pnpm lint:arch` (dependency-cruiser) : une violation fait échouer la CI.

## Arborescence
Détail et conventions de nommage : `docs/architecture/STACK_ET_ARCHITECTURE.md` §5.
- `apps/api` (serveur Fastify), `apps/web` (racine web), `apps/desktop` (Electron : `src/main`, `src/preload`,
  `src/renderer`).
- `packages/` : `domain`, `contracts`, `application`, `presenters`, `design-tokens`, `ui-react`, `diagram-sync`,
  `client-infra`, `importers`, `exporters`, `platform-web`, `platform-desktop`, `test-kit`, `ui-probe` (paquets
  `@asit/<nom>`).
- `e2e/` (Playwright, projets `web` et `desktop`), `deploy/` (Compose, Caddy, sauvegardes), `scripts/ci/`,
  `docs/` (`analyse/`, `architecture/`, `decisions/`, `rgpd/`).
- Tests à côté du code : `*.test.ts` (unitaire), `*.int.test.ts` (intégration) ; e2e dans `e2e/<web|desktop>/`.
- Nommage : fichiers en `kebab-case` avec suffixe de rôle, `PascalCase` pour types/classes, ports sans préfixe `I`.

## Commandes (install / test / lint / build)
Noms standard définis dans `docs/architecture/STACK_ET_ARCHITECTURE.md` §7, **implémentés par le ticket #5 (A4)**.
Installation et prérequis Windows : `docs/DEV_SETUP.md`.
- `pnpm install` ; `pnpm dev` (= `dev:web`), `pnpm dev:api`, `pnpm dev:desktop`
- `pnpm build` ; `pnpm package:desktop`
- `pnpm test`, `pnpm test:unit`, `pnpm test:int`, `pnpm test:coverage`
- `pnpm test:e2e`, `pnpm test:e2e:web`, `pnpm test:e2e:desktop` (requièrent `pnpm build` ; navigateur : `pnpm --filter @asit/e2e run install-browsers`)
- `pnpm lint`, `pnpm lint:arch`, `pnpm format`, `pnpm format:check`, `pnpm typecheck`
- `pnpm check` (`format:check` + `lint` + `typecheck` + `test`) : **à lancer avant toute PR**
- `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm db:reset`

Tout fonctionne sous Windows (git-bash, PowerShell) sans Docker. Versions épinglées : Node 24.14.1, pnpm 12.29.0
(DEC-0027) ; ajouter une dépendance = ajouter sa version exacte dans `catalog:` de `pnpm-workspace.yaml`. Contrôles Python :
`python3 scripts/ci/check_decision_ids.py docs/decisions/JOURNAL.md`, `python3 scripts/ci/test_check_ticket_hygiene.py`,
`python3 scripts/backlog/validate_backlog.py docs/backlog/BACKLOG_BETA.yaml` (prérequis : `python3 -m pip install -r requirements-dev.txt`).

## Comment la CI valide un ticket
Quatre checks sont **requis** pour merger dans `main` (protection de branche, DEC-0036) :
1. **`ci`** (`.github/workflows/ci.yml`, runner self-hosted `[self-hosted, asit]`) : install au lockfile figé, `format:check`,
   `lint` (ESLint + règles d'architecture), `typecheck`, `test:coverage` (unitaires + intégration, seuils de couverture),
   `build`, e2e web (Playwright + axe), e2e desktop (smoke Electron). Rapports en artefact `test-reports`.
2. **`ticket-hygiene`** (ubuntu) : le corps de la PR contient `Closes #<n°>` ; si du code source (`apps/`, `packages/`,
   `scripts/`) est modifié, au moins un fichier de test l'est aussi (`*.test.ts`, `*.spec.ts`, `e2e/`, `test_*.py`…).
   Exception : label `no-tests-needed` **et** une ligne `Justification : <au moins 15 caractères>` dans la PR.
3. **`decision-journal`** (ubuntu) : format et numérotation du journal.
4. **`backlog`** (ubuntu) : validité du plan de backlog `docs/backlog/BACKLOG_BETA.yaml` (clés, dépendances sans cycle,
   jalons, priorités, couverture des F-ids ; DEC-0035).

Donc, pour qu'une PR passe : tests dans la même PR, `pnpm check` vert en local, PR liée à un ticket. Les PR venant d'un fork
ne s'exécutent jamais sur le runner self-hosted (le check `ci` est alors « skipped » : un mainteneur doit repousser la
branche dans le dépôt pour la valider). Sur push dans `main`, `cd.yml` publie les artefacts (web, api, installeur Windows
non signé). Le runner tourne en service Windows sans bureau : ne jamais écrire dans le profil de l'utilisateur.

## Synchronisation Blame
- Le Project n°1 est synchronisé avec Blame : **ne pas renommer** les statuts (Backlog, Ready, In progress,
  In review, Done) ni les champs Priority/Size.
- Pas de draft issues : toujours de vraies issues du dépôt `ASIT-v2`.
- Les éléments du prototype (dépôt `ASIT`) ont été archivés du Project (DEC-0006) ; ne pas les restaurer.
