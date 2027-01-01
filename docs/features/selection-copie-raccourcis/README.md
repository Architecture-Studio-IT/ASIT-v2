# Sélection multiple, copie, alignement et raccourcis clavier

Ticket : #76. Décisions : [DEC-0063 et DEC-0064](../../decisions/JOURNAL.md). Identique sur le web et le desktop.

## Comportement

### Sélection

- Ctrl (Cmd sur macOS) ou Maj + clic ajoute un élément à la sélection ou l'en retire.
- Maj + glisser sur le fond trace un cadre : les nœuds et zones entièrement dedans sont sélectionnés.
- Glisser un élément sélectionné déplace tous les nœuds et zones sélectionnés, en une étape annulable.
- Les flèches déplacent la sélection de 16 px quand un élément sélectionné a le focus.
- Un simple clic ne garde que l'élément cliqué ; un clic sur le fond ou Échap vide la sélection.

### Copier, couper, coller, dupliquer

- Sont copiés les nœuds et zones sélectionnés, ainsi que les liens dont les **deux** extrémités sont copiées. Un lien
  sélectionné seul n'est pas copié.
- Les copies reçoivent de nouveaux identifiants et deviennent la sélection. Chaque opération s'annule en une étape.
- Dans le même projet, chaque collage est décalé de 32 px. Après un « couper », le premier collage reprend la place
  d'origine. Dans un autre projet, le contenu est centré sur la partie visible du canevas.
- Le collage se fait dans la même vue que la copie (réseau ou fonctionnelle). Sinon, un message l'explique et le schéma
  ne change pas.
- Les liens « héberge » entre applications et serveurs ne sont pas copiés.
- Dupliquer ne modifie pas le contenu copié.

### Aligner et répartir

Le panneau « Propriétés » propose ces actions quand plusieurs nœuds ou zones sont sélectionnés. Les liens sont ignorés.

- **Aligner** (dès deux éléments) : à gauche, au centre, à droite, en haut, au milieu, en bas, par rapport à
  l'encombrement de la sélection.
- Deux nœuds ne se recouvrent jamais après un alignement : celui qui passerait sur un autre, sélectionné ou non, est
  décalé dans l'autre sens, à 32 px.
- **Répartir** (dès trois éléments) : écarts égaux, horizontalement ou verticalement, sans changer cet encombrement.
- Chaque action s'annule en une étape. Le résultat peut sortir de la grille de 16 px.
- Déplacer une zone ne déplace pas son contenu, sauf s'il est aussi sélectionné.

### Lignes-guides

Pendant un déplacement à la souris, une ligne apparaît quand un bord ou le milieu de l'élément (ou du groupe) s'aligne
avec un autre élément. En dessous de 8 px d'écart, l'élément se cale sur la ligne. Rien ne s'affiche au clavier.

### Raccourcis

| Action | Raccourci |
|---|---|
| Copier, couper, coller, dupliquer | Ctrl + C, X, V, D |
| Tout sélectionner, désélectionner | Ctrl + A, Échap |
| Supprimer | Suppr |
| Annuler | Ctrl + Z |
| Refaire | Ctrl + Y ou Ctrl + Maj + Z |
| Enregistrer | Ctrl + S |
| Afficher l'aide | ? |

Sur macOS, Cmd remplace Ctrl. Dans un champ de saisie, aucun raccourci d'ASIT n'est intercepté. Le bouton « ? » de la
barre d'outils ouvre la même fenêtre d'aide.

## Limites

- Le contenu copié est perdu à la fermeture ou au rechargement de l'application. Il ne passe pas d'un onglet ou d'une
  fenêtre à l'autre, ni vers un autre logiciel.
- « Refaire » un collage ne resélectionne pas les copies.

## Technique

- `packages/presenters/src/editor/editor-clipboard.ts` : choix des éléments, nouveaux identifiants, décalage. Une seule
  instance, créée par `AppViewModel`, est partagée par les éditeurs successifs.
- `EditorViewModel` : `copySelection`, `cutSelection`, `paste`, `duplicateSelection`, `selectAll`, `moveElements`,
  `alignSelection`, `distributeSelection`, `snapMoves`.
- `packages/presenters/src/editor/editor-arrange.ts` : alignement, répartition, lignes-guides. La taille
  d'un nœud, `NODE_SIZE`, vient du domaine ([tracé des liens](../../technique/trace-des-liens.md)).
- `packages/ui-react/src/editor/shortcuts.ts` : liste unique des raccourcis, lue par le clavier et par la fenêtre d'aide
  (`shortcuts-help.tsx`). Pour ajouter un raccourci, compléter cette liste et `messages.shortcuts.actions`.
- `diagram-canvas.tsx` : le cadre est activé par `selectionOnDrag` pendant l'appui sur Maj, et non par `selectionKeyCode`
  de React Flow, qui le démarrerait aussi sur un élément et empêcherait Maj + clic.

## Tests

- Unitaires : `editor-clipboard.test.ts` et `editor-arrange.test.ts` (presenters), `shortcuts.test.tsx` (ui-react).
- De bout en bout : `e2e/web/editor-shortcuts.spec.ts` ; `e2e/desktop/editor.spec.ts` pour la copie d'un projet à
  l'autre et l'alignement.
