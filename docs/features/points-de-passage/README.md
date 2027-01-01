# Points de passage d'un lien

Ticket : #73. Décision : [DEC-0066](../../decisions/JOURNAL.md). Identique sur le web et le desktop.

## Comportement

Un lien peut passer par des points choisis, pour contourner un élément ou éviter un croisement. Il reste à angles droits.

| Action | Souris | Clavier |
|---|---|---|
| Ajouter un point | sélectionner le lien, puis glisser son tracé ou son étiquette | bouton « Ajouter un point de passage » du panneau « Propriétés » |
| Sélectionner un point | cliquer sur sa poignée | Tab ou Maj + Tab |
| Déplacer un point | glisser sa poignée | flèches, par pas de 16 px |
| Supprimer un point | double-cliquer sur sa poignée | Suppr |
| Revenir au parcours automatique | bouton « Réinitialiser le parcours » | même bouton |

- Les poignées apparaissent quand le lien est seul sélectionné. Leur taille à l'écran ne dépend pas du zoom.
- Les points se calent sur la grille de 16 px. Un point ajouté par le bouton se pose sur le tracé sans le changer ; il peut
  être hors grille jusqu'à son premier déplacement.
- Chaque ajout, déplacement, suppression ou réinitialisation s'annule en une étape.
- Le parcours est enregistré avec le projet et repris dans les exports SVG et PNG.

### Quand le schéma change

| Situation | Points de passage |
|---|---|
| Un seul des deux éléments reliés est déplacé | ils restent en place |
| Les deux éléments sont déplacés ensemble, du même décalage | ils suivent |
| Copier, coller, dupliquer | la copie garde le même parcours, décalé comme ses éléments |
| Disposition automatique | ils sont effacés ; une seule annulation rend les positions et les points |

## Limites

- Un projet enregistré avec cette version (format 2) ne s'ouvre plus avec une version plus ancienne d'ASIT, même sans point de
  passage.
- Le lien ne contourne pas les éléments tout seul (#75).
- Les formes courbe et droite (#72) n'existent pas encore ; elles devront prendre en compte les points de passage.

## Technique

- Modèle : `DiagramLink.waypoints`, absent quand le parcours est automatique
  ([format](../../technique/format-projet.md)).
- Tracé : `packages/domain/src/geometry/link-path.ts` ([tracé des liens](../../technique/trace-des-liens.md)).
- `EditorViewModel` : `addWaypoint`, `insertWaypoint`, `moveWaypoint`, `removeWaypoint`, `resetWaypoints`.
- `packages/presenters/src/editor/editor-waypoints.ts` : points qui suivent un déplacement, utilisé aussi pour l'aperçu.
- `packages/ui-react/src/editor/waypoint-handles.tsx` : poignées ; `diagram-canvas.tsx` : geste à la souris, enregistré au
  relâchement seulement.

## Tests

- Unitaires : `link-path.test.ts` et `project-references.test.ts` (domain), `editor-waypoints.test.ts` (presenters).
- De bout en bout : `e2e/web/editor-waypoints.spec.ts` ; `e2e/desktop/editor.spec.ts` pour l'enregistrement, la réouverture et
  l'export.
