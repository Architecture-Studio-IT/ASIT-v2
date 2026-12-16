# Journal des décisions ASIT-v2

Ce fichier est la mémoire des décisions du projet. Il est lu par tous les agents avant toute décision.

## Règles
- Toute décision (technique, organisation, périmètre) prise par un agent ou un humain est ajoutée en
  FIN de fichier, avec l'identifiant suivant : `DEC-NNNN` (4 chiffres, max existant + 1, jamais réutilisé,
  jamais renuméroté).
- Une décision n'est jamais supprimée : on la marque « Remplacée par DEC-XXXX » et on en écrit une nouvelle.
- Le script `scripts/ci/check_decision_ids.py` (workflow `decision-journal`) vérifie le format des titres,
  l'unicité, l'ordre strictement croissant et la validité des renvois « Remplacée par ».
- Format exact d'une entrée :

```
## DEC-0007 — Titre court
- Date : AAAA-MM-JJ
- Statut : Active | Remplacée par DEC-XXXX | Abandonnée
- Ticket : #<n° issue ASIT-v2>
- Contexte : …
- Décision : …
- Alternatives écartées : …
- Conséquences : …
```

## DEC-0001 — Nouvelle base du dépôt : fork ASIT-v2, main orpheline
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : le prototype (Next.js/Prisma/Go) a été écrit avant la Track Solution ; la refonte part d'une base saine.
- Décision : développement dans le fork `Architecture-Studio-IT/ASIT-v2` ; `main` est une branche orpheline (historique neuf) et branche par défaut ; l'ancien `dev` du prototype est conservé en lecture sous `legacy/prototype-dev`. Les autres branches héritées du fork ont été supprimées (elles subsistent dans `Architecture-Studio-IT/ASIT`). Choix utilisateur du 2026-12-16.
- Alternatives écartées : repartir de `dev` du prototype ; garder l'historique du prototype sur `main`.
- Conséquences : le code du prototype reste consultable (`legacy/prototype-dev`) mais n'est pas la base ; la suppression des branches `tauri-demo` et `typedoc` (non listées nommément dans le brief) a été faite aussi car elles existent dans le dépôt d'origine. Pour éviter tout force-push, `main` a été supprimée puis recréée (orpheline) après avoir basculé temporairement la branche par défaut sur `legacy/prototype-dev`.

## DEC-0002 — Format et règles des identifiants de décision
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : plusieurs agents écrivent en parallèle dans le même journal ; il faut éviter les collisions et les ambiguïtés.
- Décision : identifiants `DEC-NNNN` (4 chiffres), max existant + 1, jamais réutilisés ni renumérotés, strictement croissants dans le fichier ; décisions jamais supprimées (statut « Remplacée par DEC-XXXX »). Contrôle automatique par `scripts/ci/check_decision_ids.py` en CI sur le merge ref des PR, ce qui fait échouer une PR concurrente qui réutilise un id.
- Alternatives écartées : un fichier par décision (ADR) ; ids par hash ou date.
- Conséquences : en cas de collision, la PR mergée en second doit renuméroter son entrée (non encore mergée) avant merge.

## DEC-0003 — Langues
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : équipe francophone, outillage et écosystème anglophones.
- Décision : documentation, tickets et journal des décisions en français ; code, identifiants, noms de branches et messages de commit en anglais, au format Conventional Commits.
- Alternatives écartées : tout en anglais ; tout en français.
- Conséquences : les modèles d'issues et de PR sont en français ; les titres de commits/PR en anglais.

## DEC-0004 — Workflow ticket obligatoire
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : le développement est piloté par des agents IA qui suivent le GitHub Project « ASIT Orga » (n°1), synchronisé avec Blame.
- Décision : toute tâche a une issue du dépôt ASIT-v2 dans le Project n°1 (jamais de draft issue) ; si elle n'existe pas elle est créée avant de commencer. Statuts Backlog → Ready → In progress → In review → Done (noms identiques à Blame, non renommables). Branche `<type>/<n°issue>-<slug>`, PR avec `Closes #<n°>`, merge squash une fois les checks verts. Travail hors périmètre découvert → nouveau ticket.
- Alternatives écartées : travail sans ticket ; draft issues du Project.
- Conséquences : détails et commandes `gh` dans `CLAUDE.md`.

## DEC-0005 — CI : runner self-hosted Windows + contrôles légers sur ubuntu-latest
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : besoin de lancer les tests sans consommer de minutes GitHub Actions et avec la machine de développement Windows.
- Décision : un runner GitHub Actions self-hosted Windows installé comme service (choix utilisateur) exécute les tests ; les contrôles légers (ex. journal des décisions) restent sur `ubuntu-latest`. L'installation du runner relève de la tâche R1, la CI applicative de A4.
- Alternatives écartées : tout sur runners hébergés GitHub.
- Conséquences : le dépôt étant public, les PR de forks ne doivent pas exécuter de code sur le runner self-hosted (à traiter par A4).

## DEC-0006 — Traitement des éléments du prototype dans le Project n°1
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : le Project n°1 contenait 6 éléments ouverts (statuts Backlog/Ready/In review) du dépôt prototype `ASIT` (#37, #39, #42, #44, #57, #58) qui seraient importés dans Blame et pollueraient le backlog de la refonte.
- Décision : ces 6 éléments sont archivés dans le Project (réversible, `gh project item-archive`) et chaque issue reçoit le commentaire « Remplacé par la refonte ASIT-v2 ». Les issues du prototype ne sont ni fermées ni modifiées autrement ; les éléments déjà « Done » restent en place.
- Alternatives écartées : fermer les issues ; les laisser dans le Project.
- Conséquences : le Project ne contient plus d'élément ouvert du prototype ; le besoin fonctionnel éventuel est repris par le backlog (A5).

## DEC-0007 — Identifiants de statut du Project écrits en dur dans CLAUDE.md
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : chaque agent aurait sinon à redécouvrir les ids des champs Status/Priority/Size via `gh project field-list`.
- Décision : les ids du Project (projet, champ Status et ses options, Priority, Size) sont copiés dans `CLAUDE.md`.
- Alternatives écartées : les redécouvrir à chaque tâche.
- Conséquences : si le champ Status est recréé ou ses options modifiées, `CLAUDE.md` doit être mis à jour.

## DEC-0008 — Labels
- Date : 2026-12-16
- Statut : Active
- Ticket : #1
- Contexte : besoin de classer les issues par type et par zone.
- Décision : labels `type:story`, `type:task`, `type:bug`, `type:epic` et `area:docs`, `area:ci`, `area:infra`, `area:backend`, `area:frontend`, `area:desktop`, `area:data`, `area:catalog`, `area:design` (la stack n'étant pas choisie, les zones sont génériques ; A3/A5 pourront en ajouter).
- Alternatives écartées : labels spécifiques à une techno.
- Conséquences : les modèles d'issues appliquent automatiquement le label `type:*`.

## DEC-0008 — Doublon
- Date : 2026-12-16
- Statut : Active
