# Tracé des liens et taille des cartes

L'éditeur et l'export SVG/PNG dessinent les liens avec la même fonction pure, `linkPath`
(`packages/domain/src/geometry/link-path.ts`). Décision : DEC-0065. Ticket : #71. Identique sur le web et le desktop.

## Taille des cartes

`NODE_SIZE` (`packages/domain/src/geometry/node-geometry.ts`) vaut 192 × 64, autour du centre du nœud (DEC-0050). C'est la
seule définition : éditeur, export, disposition automatique, alignement et lignes-guides l'utilisent.

## `linkPath(link, from, to)`

Rend :

- `path` : l'attribut `d` du tracé, arrondi au centième ;
- `label` : le centre de l'étiquette ;
- `points` : les sommets, utilisés par l'export pour calculer la taille du dessin.

Règles du tracé :

1. Le lien part du point de départ de la première carte et arrive au point d'arrivée de la seconde. Sans point déplacé :
   milieu du bas et milieu du haut.
2. Il quitte chaque carte tout droit sur 20 px, puis tourne à angle droit, avec des coins arrondis de 5 px.
3. Du côté d'une flèche, il s'arrête à 8 px de la carte : dans l'éditeur, le point de connexion cacherait la pointe.

`orthogonalPath` calcule le tracé entre deux extrémités quelconques, avec les mêmes règles que `getSmoothStepPath` de React
Flow. Il ne contourne pas les autres cartes (#75). Les autres formes (#72) n'existent pas encore
dans le modèle : elles s'ajouteront à cette fonction.

## Points de passage

Avec `link.waypoints`, le tracé passe par chaque point, dans l'ordre, toujours à angles droits. Entre deux points non
alignés, il choisit le parcours qui a le moins d'angles, évite les demi-tours et, à égalité, ne tourne pas sur un point.
L'étiquette se place au milieu du plus long segment. Sans point, le tracé est inchangé.

`waypointIndexAt` donne le rang où insérer un nouveau point, d'après l'endroit du tracé qui a été saisi.
Fonctionnalité : [points de passage](../features/points-de-passage/README.md).

## Qui l'utilise

- Éditeur : `diagram-canvas.tsx` calcule le tracé, avec la position affichée pendant un déplacement ; `link-edge.tsx`
  l'affiche. L'UI passe par `presenters`, qui réexporte la fonction.
- Export : `packages/exporters/src/svg/render-project-svg.ts`.

Seul le trait provisoire, pendant la création d'un lien à la souris, utilise encore la fonction de React Flow.

## Cartes dans l'export

L'export dessine la même carte que l'éditeur, sans les points de connexion. Un libellé trop long passe sur deux lignes plus
petites, puis est coupé par « … » ; le texte complet reste dans l'élément `<title>` du SVG. L'éditeur le coupe toujours sur
une ligne.

L'export dessine les étiquettes des liens par-dessus les cartes. Dans l'éditeur, elles restent dessous, même quand le lien est
sélectionné : entre deux cartes proches, une étiquette peut y être en partie cachée.

## Tests

- `packages/domain/src/geometry/link-path.test.ts` : quatre côtés, cartes proches, superposées, alignées.
- `packages/ui-react/src/editor/link-path.test.ts` : comparaison avec React Flow sur 1 296 cas.
- `packages/exporters/src/svg/render-project-svg.test.ts` : l'export reprend la description de `linkPath`.
- `e2e/web/export-links.spec.ts` et `e2e/desktop/editor.spec.ts` : tracés et étiquettes de l'éditeur comparés au fichier
  exporté.
