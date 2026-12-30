# Documentation ASIT-v2

Point d'entrée de toute la documentation du dépôt. Pour travailler dans ce dépôt, lisez aussi
[`CLAUDE.md`](../CLAUDE.md) (méthode de travail des agents).

## Sommaire

| Dossier | Contenu |
|---|---|
| [`technique/`](technique/) | Documentation technique : architecture, installation, desktop, déploiement, format de projet. |
| [`features/`](features/) | Une fiche par fonctionnalité livrée (`features/<slug>/README.md`). |
| [`decisions/`](decisions/) | Le journal des décisions (`JOURNAL.md`, DEC-0001 à DEC-0061) et le modèle d'une décision (`_MODELE.md`). |
| [`produit/`](produit/) | Vision produit : normes des schémas et principes du designer (`produit-normes.md`), analyse des documents ASIT_docs (`produit-analyse/`). |

## Documentation technique (`technique/`)

| Document | Sujet |
|---|---|
| [`technique/DEV_SETUP.md`](technique/DEV_SETUP.md) | Prérequis, installation, commandes de lancement, tests et qualité, CI, dépannage. |
| [`technique/architecture/STACK_ET_ARCHITECTURE.md`](technique/architecture/STACK_ET_ARCHITECTURE.md) | Stack technique et architecture logicielle : couches, paquets, règles de dépendances. |
| [`technique/desktop.md`](technique/desktop.md) | Spécificités de la version desktop Electron (démarrage, données, exports). |
| [`technique/deploiement.md`](technique/deploiement.md) | Docker Compose local et CD des artefacts (web, API, installeur Windows). |
| [`technique/projet.md`](technique/projet.md) | Format du projet : modèle `Project`, schémas réseau et fonctionnel, JSON versionné. |
| [`technique/backlog/BACKLOG_MVP.yaml`](technique/backlog/BACKLOG_MVP.yaml) | Source de vérité du découpage (jalons, épics, stories). |
| [`technique/backlog/stories/`](technique/backlog/stories/) | Une fiche détaillée par story (`MVP-NNN.md`). |
| [`technique/backlog/ISSUES_MAP.json`](technique/backlog/ISSUES_MAP.json) | Correspondance story → issue GitHub. |
| [`technique/backlog/archive-beta/`](technique/backlog/archive-beta/) | Archive du backlog bêta (remplacé par le recadrage S1, DEC-0039 à DEC-0049). |
| [`technique/demo.md`](technique/demo.md) | Guide de démonstration en six étapes (≈ 8 minutes). |

## Fonctionnalités (`features/`)

Un dossier par fonctionnalité, au nom anglais en `kebab-case`, avec un `README.md` rédigé d'après
[`features/_MODELE/README.md`](features/_MODELE/README.md) : résumé, comportement attendu, parcours utilisateur,
différences web / desktop, fichiers principaux du code, tests qui la couvrent, tickets et décisions liées.

| Fonctionnalité | Slug |
|---|---|
| Éditeur de schémas (canevas, palette, liens, zones, disposition) | [`editeur`](features/editeur/README.md) |
| *(à compléter par DOC-05 : projets et stockage local, exports, projet d'exemple, application desktop…)* | |

## Décisions (`decisions/`)

`decisions/JOURNAL.md` contient toutes les décisions, de DEC-0001 à DEC-0061, en une entrée par décision
(au format décrit en tête du fichier). Le ticket `DOC-02` les sépare en un fichier par décision.
Règles : un numéro n'est jamais réutilisé ; une décision remplacée est marquée « Remplacée par DEC-XXXX ».
Contrôle : `python3 scripts/ci/check_decision_ids.py docs/decisions/JOURNAL.md`.

## Produit (`produit/`)

| Document | Sujet |
|---|---|
| [`produit/produit-normes.md`](produit/produit-normes.md) | Normes des schémas (ANSSI, ArchiMate, C4) et principes du designer ASIT. |
| [`produit/produit-analyse/01_ANALYSE_ASIT_DOCS.md`](produit/produit-analyse/01_ANALYSE_ASIT_DOCS.md) | Périmètre produit, F-ids et questions Q1-Q19 issues de ASIT_docs. |
| [`produit/produit-analyse/02_AUDIT_PROTOTYPE.md`](produit/produit-analyse/02_AUDIT_PROTOTYPE.md) | Audit du prototype précédent. |

## Règle de rangement : où mettre un nouveau document

1. **Documentation technique** (architecture, installation, desktop, déploiement, format de projet, backlog)
   → `docs/technique/`. Un fichier par sujet, en `kebab-case` ou en MAJUSCULES comme l'existant
   (`STACK_ET_ARCHITECTURE.md`), et référencé dans le tableau « Documentation technique » de cette page.
2. **Fonctionnalité** (ce qu'elle fait, comment elle se comporte, ses fichiers, ses tests)
   → `docs/features/<slug>/README.md`, d'après le modèle de [`features/_MODELE/README.md`](features/_MODELE/README.md).
   Le slug est anglais, en `kebab-case`, et le nom français est donné dans le tableau des fonctionnalités.
3. **Décision** (choix structurant : dépendance, format, sécurité, comportement discutable, périmètre)
   → une entrée à la fin de `docs/decisions/JOURNAL.md` (numéro = plus grand existant + 1), au format décrit en tête
   du fichier, jusqu'à ce que `DOC-02` les sépare en un fichier par décision.
4. **Product backlog** (découpage, jalons, stories) → `docs/technique/backlog/`.
5. **Document hors des catégories ci-dessus** (note d'analyse, compte rendu) → le dossier le plus proche
   (produit ou technique) et ajoutez-le au sommaire de cette page.

Les liens entre documents sont **relatifs** (`../technique/...`, `DEC-XXXX` pour un renvoi de décision) : ils sont
vérifiés en CI par `python3 scripts/ci/check_docs.py docs`.