# Éditeur de schémas

## Résumé

L'éditeur d'ASIT permet de dessiner et de modifier un schéma d'architecture : un canevas React Flow avec une
palette de nœuds typés (réseau et fonctionnel), des liens annotés, des zones, un panneau de propriétés,
annuler/refaire, une disposition automatique elkjs et un recadrage de la vue. Il est commun au web et au desktop.

## Comportement attendu

- Le canevas affiche le schéma de la vue active (`Réseau` ou `Fonctionnel`) ; on bascule d'une vue à l'autre par les
  onglets de l'écran.
- Cliquer un type dans la palette ajoute un nœud au schéma ; le sélectionner ouvre le panneau de propriétés
  (libellé, adresse IP, modèle, technologie, notes selon le type).
- Un lien se crée en glissant d'un point de départ vers un point d'arrivée ; les deux points sont déplaçables sur le
  contour de la carte (DEC-0059). Le lien porte protocole, port, débit, sens et style.
- Les zones (site, sous-réseau/VLAN, DMZ, cloud, domaine fonctionnel) sont des rectangles de fond dont le rattachement
  se calcule par la géométrie : le parent est le plus petit rectangle contenant la zone et de surface strictement
  supérieure (DEC-0050).
- Chaque commande validée est une étape annulable (`annuler` / `refaire`) ; un enregistrement est planifié après
  chaque commande (DEC-0052).
- « Disposer automatiquement » (elkjs, DEC-0055) repositionne le schéma en une seule étape annulable, recadre la vue
  après la disposition (compteur `fitRequest`, DEC-0056) et ignore un appel pendant une disposition en cours.
- Cas limites : un projet stocké illisible reste listé « Illisible » (non ouvrable, supprimable) ; une disposition
  sans effet n'ajoute aucune étape ; les zones de même surface restent dans l'ordre du schéma sans cycle.

## Parcours utilisateur

1. Créer un projet depuis l'écran « Mes projets », ou l'ouvrir depuis la liste.
2. Ajouter des nœuds depuis la palette ; les déplacer, les sélectionner, modifier leurs propriétés.
3. Créer des liens entre les points des cartes ; changer leur protocole, leur port et leur sens.
4. Ajouter des zones ; les nœud à l'intérieur d'une zone y est rattaché par sa position.
5. Basculer sur l'onglet « Fonctionnel » ; utiliser le lien « Hébergée sur » pour relier une application à un serveur.
6. « Disposer automatiquement » pour repositionner le schéma ; annuler/refaire pour revenir en arrière.
7. Exporter en SVG ou PNG depuis le menu d'export (fiche « Export »).

## Différences web / desktop

Règle de parité DEC-0061 : l'éditeur est identique sur les deux versions.

| Aspect | Web | Desktop |
|---|---|---|
| Stockage | `localStorage` du navigateur | `localStorage` de l'origine `app://asit` (profil Electron) |
| Export | Téléchargement par ancre | Boîte « Enregistrer sous » |
| Lancement | `pnpm dev` (<http://127.0.0.1:5173>) | `pnpm dev:desktop` |

## Fichiers principaux du code

| Rôle | Chemin |
|---|---|
| Vocabulaire des types et zones | `packages/domain/src/schema/vocabulary.ts` |
| Modèle `Diagram`, nœuds, liens, zones | `packages/domain/src/schema/diagram.ts` |
| View-model de l'éditeur | `packages/presenters/src/editor/editor.view-model.ts` |
| Géométrie des zones | `packages/presenters/src/editor/zone-geometry.ts` |
| Canevas React Flow | `packages/ui-react/src/editor/diagram-canvas.tsx` |
| Écran, palette, propriétés, menu | `packages/ui-react/src/editor/editor-screen.tsx`, `palette-panel.tsx`, `properties-panel.tsx`, `export-menu.tsx` |
| Disposition elkjs | `packages/client-infra/src/elk-layout-engine.ts` |
| Symboles des types | `packages/design-tokens/src/node-symbols.ts` |
| Composition web / desktop | `apps/web/src/compose.ts`, `apps/desktop/src/renderer/compose.ts` |

## Tests qui la couvrent

| Niveau | Fichiers |
|---|---|
| Unitaires | `packages/presenters/src/editor/editor.view-model.test.ts`, `zone-geometry.test.ts` |
| Intégration | `packages/client-infra/src/elk-layout-engine.int.test.ts` |
| Écrans | `packages/ui-react/src/editor/editor.test.tsx`, `links-zones.test.tsx`, `properties-panel.test.tsx`, `view-switcher.test.tsx`, `auto-layout.test.tsx` |
| E2E web | `e2e/web/editor.spec.ts`, `editor-links-zones.spec.ts`, `editor-anchors.spec.ts`, `auto-layout.spec.ts`, `functional-view.spec.ts` |
| E2E desktop | `e2e/desktop/editor.spec.ts` |

## Tickets

- `MVP-004` — View-model de l'éditeur : nœuds, sélection, annuler/refaire (issue #25)
- `MVP-005` — View-model de l'éditeur : liens et zones (issue #26)
- `MVP-006` — Écran éditeur : canevas React Flow, palette et propriétés (issue #27)
- `MVP-007` — Liens, zones et leurs propriétés dans le canevas (issue #40)
- `MVP-012` — Vue fonctionnelle et lien « héberge » (issue #33)
- `MVP-014` — Disposition automatique elkjs (issue #47)
- `MVP-016` — Recadrer la vue après la disposition automatique (issue #50)

## Décisions liées

- [DEC-0013 — React Flow, elkjs et exports depuis le modèle](../../decisions/JOURNAL.md) : choix du canevas et du moteur de disposition.
- [DEC-0047 — Périmètre du MVP : le designer de schémas](../../decisions/JOURNAL.md) : zones en rectangles, coordonnées absolues, lien « héberge ».
- [DEC-0050 — Centre des nœuds et limites des zones](../../decisions/JOURNAL.md) : ancrage des nœuds et calcul du parent d'une zone.
- [DEC-0052 — Enregistrement des projets](../../decisions/JOURNAL.md) : enregistrement planifié après chaque commande validée.
- [DEC-0055 — Disposition automatique elkjs](../../decisions/JOURNAL.md) : zones composées, graine fixe, étape annulable unique.
- [DEC-0056 — Recadrage après disposition](../../decisions/JOURNAL.md) : compteur `fitRequest` et `fitView` différé.
- [DEC-0059 — Points de connexion déplaçables](../../decisions/JOURNAL.md) : `sourceAnchor` / `targetAnchor` sur les nœuds.