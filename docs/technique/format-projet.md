# Format des projets enregistrés

Un projet est un document JSON produit par `serializeProject` et relu par `parseProject`
(`packages/domain/src/schema/`). Le web et le desktop partagent ce code. Décisions : DEC-0047 (modèle), DEC-0059 (points
de connexion), DEC-0062 (migrations), DEC-0066 (points de passage).

## Contenu (version 2, version courante)

| Champ | Contenu |
|---|---|
| `schemaVersion` | version du format, entier à partir de 1 (`CURRENT_SCHEMA_VERSION`) |
| `id` | identifiant du projet |
| `meta` | `name`, `title`, `version` (celle du schéma, saisie par l'utilisateur), `date` (`AAAA-MM-JJ`), `author` |
| `network`, `functional` | un schéma par vue : `view`, `nodes`, `links`, `zones` |
| `hosting` | liens « héberge » : `applicationId`, `serverId` |

Les types exacts et les champs facultatifs sont définis dans `project.ts`, `diagram.ts` et `vocabulary.ts`.

| Version | Changement |
|---|---|
| 1 | format initial |
| 2 | `waypoints` facultatif sur un lien : liste ordonnée de points `{ x, y }` (#73) |

## Lecture d'un projet

1. Le texte doit être du JSON, sinon `INVALID_JSON`.
2. `migrateProject` (`project-migrations.ts`) lit `schemaVersion` et applique les migrations manquantes, une version à la
   fois. Une version plus récente que l'application donne `SCHEMA_VERSION_UNSUPPORTED`.
3. La forme est vérifiée, sinon `INVALID_SHAPE`. Les clés inconnues sont ignorées, donc perdues au prochain enregistrement.
4. `validateProject` vérifie séparément la cohérence (identifiants, liens, zones, hébergement). L'ouverture d'un projet
   ne l'appelle pas.

La migration se fait en mémoire : le document stocké n'est réécrit qu'au prochain enregistrement.

### Projet enregistré par une version plus récente d'ASIT

Il reste listé avec la mention « Mise à jour d'ASIT requise » et ne peut être ni ouvert ni renommé. Le dépôt refuse
aussi de l'écraser (`PROJECT_TOO_RECENT`), par exemple depuis un onglet resté ouvert sur une ancienne version.
L'utilisateur peut toujours le supprimer, après confirmation.

## Faire évoluer le format

| Changement | Que faire |
|---|---|
| Champ facultatif dont la perte est sans conséquence (valeur recalculable) | pas de nouvelle version |
| Champ facultatif qui porte un choix ou une saisie de l'utilisateur (couleur, points de passage, machine…) | **nouvelle version** |
| Champ obligatoire, renommé, supprimé, ou dont le sens change | **nouvelle version** |
| Nouvelle valeur dans un vocabulaire (type d'élément, style…) | **nouvelle version** |

Raison : une application plus ancienne ignore un champ inconnu et le supprime en enregistrant. Seul un changement de
version l'empêche d'ouvrir le projet, donc d'abîmer les données. Des champs livrés ensemble partagent une même version.

Pour passer de la version n à n + 1 :

1. Ajouter la migration **à la fin** de `PROJECT_MIGRATIONS`. Pour un simple champ facultatif, elle rend le projet tel quel :
   `(project) => project`. `schemaVersion` est mis à jour par `migrateProject`.
2. Passer `CURRENT_SCHEMA_VERSION` à n + 1, puis adapter les types et `parseProject`.
3. Ajouter un projet de référence `fixtures/project-v<n + 1>.json` et l'inscrire dans `project-references.test.ts`.
4. Mettre à jour cette page.

Une migration est pure, ne suppose pas que les données sont valides, et n'est plus modifiée une fois livrée. Les projets
de référence existants ne sont jamais modifiés non plus. Les tests échouent si la chaîne, la version courante et les
projets de référence ne concordent pas.
