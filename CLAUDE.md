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
- Une PR qui modifie du code sans modifier de test est refusée par la CI (mécanisme ajouté par le ticket A4).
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
À compléter par A3.

## Architecture
À compléter par A3.

## Arborescence
À compléter par A3.

## Commandes (install / test / lint / build)
À compléter par A3 (puis A4).

## Synchronisation Blame
- Le Project n°1 est synchronisé avec Blame : **ne pas renommer** les statuts (Backlog, Ready, In progress,
  In review, Done) ni les champs Priority/Size.
- Pas de draft issues : toujours de vraies issues du dépôt `ASIT-v2`.
- Les éléments du prototype (dépôt `ASIT`) ont été archivés du Project (DEC-0006) ; ne pas les restaurer.
