# CLAUDE.md — instructions pour les agents ASIT-v2

Lu par tout agent travaillant dans ce dépôt (`AGENTS.md` y renvoie). Ce fichier dit **comment travailler** ; les choix
techniques et leurs raisons sont dans `docs/`.

## Le projet
**ASIT (Architect Studio IT)** aide un architecte à reconstituer une infrastructure existante, à concevoir son évolution
et à la faire valider : designer de schémas (vues réseau et fonctionnelle), catalogue de machines, import d'inventaire,
travail à plusieurs, exports. C'est un vrai produit, destiné à des organisations ; la phase « MVP de démo » est
terminée (DEC-0060).

Deux versions, un seul code :
- **Desktop** (Electron), version **prioritaire** : fonctionne sans aucun serveur public ASIT, données gardées sur le poste ou
  dans le réseau de l'organisation.
- **Web** : site hébergé, avec comptes et catalogue en ligne.

**Règle de parité (DEC-0061)** : toute fonctionnalité existe sur les deux versions et y est testée. Les seules
différences admises sont celles listées dans DEC-0061 ; en ajouter une demande une nouvelle décision.

Cap produit issu du registre EIP : ASIT ne fait pas de gestion documentaire (D30) ; l'import d'un existant passe d'abord
par un fichier ou un export de CMDB, le scan reste une option (D31) ; les schémas sont versionnés et rangés en dossiers (D33) ;
l'édition à plusieurs en temps réel est importante (D34).

## Autonomie
- Travaille seul à partir du ticket. Si un point est ambigu, tranche, justifie et consigne la décision.
- Lis les décisions liées avant de choisir. Une décision active ne se contourne pas : elle se remplace par une nouvelle.
- Vise la solution la plus simple qui répond **entièrement** au besoin, avec la qualité attendue d'un produit :
  erreurs traitées, données protégées, accessibilité, tests.
- Demande un accord humain avant de : engager une dépense, envoyer des données d'utilisateurs à un tiers, supprimer
  des données réelles, ou réécrire un historique partagé.
- Ce dépôt est **public** : aucun secret, aucune adresse de serveur, aucune donnée personnelle, aucun extrait d'entretien.
- N'affirme jamais qu'une chose est vérifiée sans la sortie de la commande qui le prouve. Dis ce qui n'a pas été testé.

Langues : documentation, tickets et décisions en **français** ; code, identifiants, branches et commits en **anglais**
(Conventional Commits : `feat:`, `fix:`, `docs:`, `test:`, `chore:`, `ci:`, `refactor:`).

## Traiter un ticket
Dépôt `Architecture-Studio-IT/ASIT-v2`, Project « ASIT Orga » (n°1). La branche de travail est **`dev`** ; `main` est
la version publiée.

1. **Partir d'une base à jour** : `git fetch origin dev`, puis `git rev-list --left-right --count dev...origin/dev` doit
   donner `0 0`. Si `dev` est en retard : `git merge --ff-only origin/dev`. En cas d'avance, de divergence ou de travail non
   commité, s'arrêter et le signaler, sans reset ni fusion forcée (DEC-0051).
2. **Trouver le ticket** : `gh issue list -R Architecture-Studio-IT/ASIT-v2 --state all --search "<mots-clés>"`. S'il n'existe
   pas, le créer avec le modèle adapté, un label `type:*`, et l'ajouter au Project, sauf si l'humain demande de s'en passer.
   Vérifier que les tickets dont il dépend sont terminés. Jamais de draft issue.
3. **Statut** `In progress`, puis branche `<type>/<n°issue>-<slug>` depuis `origin/dev`.
4. **Coder et tester**, sur web **et** desktop.
5. **Mettre à jour la documentation** (section suivante).
6. **Se resynchroniser** : `pnpm sync:check`. En cas d'échec, `git merge origin/dev` (jamais de rebase d'une branche
   poussée), renuméroter ses propres décisions, puis chercher les conflits que git ne voit pas : textes, boutons ou
   signatures modifiés et utilisés par le code arrivé entre-temps (DEC-0053). Relancer les contrôles.
7. **PR vers `dev`** avec le modèle du dépôt, titre en Conventional Commit anglais, corps contenant `Closes #<n°>`.
   Statut `In review`. Merge **squash** une fois les checks verts, puis statut `Done`.

Travail hors du périmètre du ticket : créer un autre ticket et le lier, ne pas élargir le tien.

### Project n°1
Synchronisé avec Blame : ne pas renommer les statuts ni les champs Priority / Size.
```
gh project item-add 1 --owner Architecture-Studio-IT --url <url de l'issue>
gh project item-list 1 --owner Architecture-Studio-IT --format json -L 200     # id de l'élément (PVTI_…)
gh project item-edit --id <PVTI_…> --project-id PVT_kwDOD8sV3c4BQjEu --field-id <champ> --single-select-option-id <option>
```
| Champ | Id | Options |
|---|---|---|
| Status | `PVTSSF_lADOD8sV3c4BQjEuzg-on0M` | Backlog `f75ad846`, Ready `61e4505c`, In progress `47fc9ee4`, In review `df73e18b`, Done `98236657`, Discarded `3b7e4759` |
| Priority | `PVTSSF_lADOD8sV3c4BQjEuzg-opHE` | P0 `79628723`, P1 `0a877460`, P2 `da944a9c` |
| Size | `PVTSSF_lADOD8sV3c4BQjEuzg-opHI` | XS `6c6483d2`, S `f784b110`, M `7515a9f1`, L `817d0097`, XL `db339eb2` |

## Documentation : obligatoire à chaque ticket
Un ticket n'est pas terminé tant que la documentation ne décrit pas ce qui a été livré.

- **Fonctionnalité ajoutée, modifiée ou retirée** → `docs/features/<slug>/README.md` : résumé, comportement, parcours,
  différences web / desktop, fichiers principaux, tests, tickets, **liens vers les décisions**. Créer le dossier s'il manque.
- **Architecture, installation, déploiement ou format de données modifié** → documentation technique correspondante.
- **Choix structurant** (dépendance, format, sécurité, comportement discutable, périmètre) → une décision.
- Décrire le comportement réel, vérifié dans l'application, pas l'intention du ticket.

**Décisions** : `docs/decisions/JOURNAL.md`, à la fin du fichier, en suivant le format décrit en tête, jusqu'à ce que le ticket
`DOC-02` les sépare en un fichier par décision. Rubriques : titre, résumé, ticket associé, contexte, décision,
conséquences. Numéro = plus grand existant + 1, jamais réutilisé. On ne supprime pas une décision : on la marque
« Remplacée par DEC-XXXX ». Contrôle : `python3 scripts/ci/check_decision_ids.py docs/decisions/JOURNAL.md`.

**Sommaire de la documentation** : `docs/README.md` (sommaire et règle de rangement : où mettre un nouveau document).
Contrôle des liens et des `README.md` de fonctionnalités : `python3 scripts/ci/check_docs.py docs`.

## Architecture
Détail : `docs/technique/architecture/STACK_ET_ARCHITECTURE.md`. Hexagonale :
`domain` (pur) → `application` (cas d'usage et ports) → `presenters` (view-models sans interface) → `ui-react` (rendu).
Les adaptateurs (`client-infra`, `diagram-sync`, `importers`, `exporters`, `platform-web`, `platform-desktop`) implémentent
les ports. `apps/web` et `apps/desktop` assemblent le tout ; `apps/api` est le serveur.

- **L'UI est remplaçable** : ce qui est affiché, activé, sélectionné ou en erreur se décide dans un view-model
  (`getSnapshot()` / `subscribe()`), sans React, DOM ni CSS. Les view-models émettent des codes ; les textes français
  sont dans `ui-react`, qui ne dépend que de `presenters` et `design-tokens`.
- `domain` n'a aucune dépendance : ni E/S, ni `Date.now()`, ni `Math.random()`. Erreurs attendues en `Result<T, E>`.
- Une fonctionnalité dépendant d'un serveur passe par un **port**, avec un adaptateur utilisable par le desktop.
- Droits et validation sont contrôlés côté serveur, jamais seulement dans l'interface.
- Desktop : `contextIsolation` et `sandbox` actifs, IPC à liste fermée validée par Zod, aucune requête vers Internet.
- `pnpm lint:arch` vérifie les dépendances entre paquets : une violation fait échouer la CI.

Stack : TypeScript strict, Node 24, pnpm et Turborepo, React 19 et Vite, React Flow, elkjs, Electron, Fastify 5, Zod,
Drizzle et PostgreSQL (PGlite en tests et en développement), Vitest, Playwright, axe-core. Une nouvelle dépendance
s'ajoute en version exacte dans `catalog:` de `pnpm-workspace.yaml` et se justifie par une décision si elle est structurante.

Nommage : fichiers en `kebab-case` avec suffixe de rôle, types et classes en `PascalCase`, ports sans préfixe `I`.

## Tests
- Chaque ticket livre ses tests : `*.test.ts` (unitaire) et `*.int.test.ts` (intégration) à côté du code, e2e dans
  `e2e/web/` et `e2e/desktop/`.
- Tester les critères d'acceptation, les cas d'erreur et les cas limites, pas seulement le cas nominal.
- Corriger un bug commence par un test qui le reproduit. Ne jamais affaiblir ou ignorer un test pour faire passer la CI.

## Commandes
Prérequis et installation : `docs/technique/DEV_SETUP.md`. Tout fonctionne sous Windows sans Docker.
- Lancer : `pnpm install`, `pnpm dev` (web, `http://127.0.0.1:5173`), `pnpm dev:desktop`, `pnpm dev:api`
- Vérifier : **`pnpm check`** avant toute PR (format, lint, types, tests) ; `pnpm lint:arch`, `pnpm test:unit`, `pnpm test:int`
- E2E (après `pnpm build`) : `pnpm test:e2e:web`, `pnpm test:e2e:desktop` ; navigateur : `pnpm --filter @asit/e2e run install-browsers`
- Construire : `pnpm build`, `pnpm package:desktop` ; base locale : `pnpm db:generate`, `db:migrate`, `db:seed`, `db:reset`

## CI
Checks de chaque PR : `ci` (qualité, tests, build, e2e web et desktop, sur runner Windows), `ticket-hygiene`
(`Closes #<n°>` et tests présents quand du code change ; exception : label `no-tests-needed` et ligne `Justification : …`),
`decision-journal`, `backlog`, `docs` (liens relatifs de `docs/` et `README.md` de chaque fonctionnalité).
Ils sont requis pour merger dans `main`. Le code d'un fork ne s'exécute jamais sur le runner.
Sur ce runner, qui tourne en service sans bureau, ne jamais écrire dans le profil de l'utilisateur.
