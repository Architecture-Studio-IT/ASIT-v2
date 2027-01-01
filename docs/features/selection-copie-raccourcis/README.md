# Sélection multiple, copie et raccourcis clavier

Ticket : #76 (première étape). Décision : DEC-0063. Identique sur le web et le desktop.

L'alignement, la répartition et les lignes-guides du même ticket ne sont pas encore livrés.

## Comportement

### Sélection

- Ctrl (Cmd sur macOS) ou Maj + clic ajoute un élément à la sélection ou l'en retire.
- Maj + glisser sur le fond trace un cadre : les nœuds et zones entièrement dedans sont sélectionnés.
- Glisser un élément sélectionné déplace tous les nœuds et zones sélectionnés, en une étape annulable.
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
- `EditorViewModel` : `copySelection`, `cutSelection`, `paste`, `duplicateSelection`, `selectAll`, `moveElements`.
- `packages/ui-react/src/editor/shortcuts.ts` : liste unique des raccourcis, lue par le clavier et par la fenêtre d'aide
  (`shortcuts-help.tsx`). Pour ajouter un raccourci, compléter cette liste et `messages.shortcuts.actions`.
- `diagram-canvas.tsx` : le cadre est activé par `selectionOnDrag` pendant l'appui sur Maj, et non par `selectionKeyCode`
  de React Flow, qui le démarrerait aussi sur un élément et empêcherait Maj + clic.

## Tests

- Unitaires : `editor-clipboard.test.ts` (presenters), `shortcuts.test.tsx` (ui-react).
- De bout en bout : `e2e/web/editor-shortcuts.spec.ts` ; `e2e/desktop/editor.spec.ts` pour la copie d'un projet à l'autre.
