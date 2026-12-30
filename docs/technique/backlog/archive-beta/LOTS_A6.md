# Répartition des épics en lots pour A6 (rédaction détaillée des user stories)

Ticket #6 (agent A5), 2026-12-16. Source : [`BACKLOG_BETA.yaml`](BACKLOG_BETA.yaml) ; vue lisible :
[`BACKLOG_BETA.md`](BACKLOG_BETA.md). Les lots sont équilibrés en **points** (XS = 1, S = 2, M = 3) et regroupent des
épics qui se lisent ensemble, pour qu'un agent A6 connaisse le contexte de toutes les stories qu'il détaille.

| Lot | Thème | Épics | Stories | Points | dont P0 |
|---|---|---|---|---|---|
| 1 | Socle, comptes, exploitation | EP01, EP02, EP03, EP04, EP18, EP19 | 35 | 75 | 29 |
| 2 | Schéma : import, éditeur, collaboration, parcours | EP05, EP06, EP07, EP08, EP13 | 30 | 71 | 21 |
| 3 | Cycle de vie : validation, versions, catalogue, exports | EP09, EP10, EP11, EP12 | 30 | 71 | 22 |
| 4 | Bêta : retours, testeurs, RGPD, desktop, docs, maquettes | EP14, EP15, EP16, EP17, EP20, EP21 | 36 | 78 | 17 |
| **Total** | | 21 épics | **131** | **295** | **89** |

## Lot 1 — Socle, comptes, exploitation
- EP01 Socle applicatif (US-001 à US-005)
- EP02 Design system et coquilles d'interface (US-006 à US-010)
- EP03 Comptes et authentification (US-011 à US-016)
- EP04 Projets, dossiers et membres (US-017 à US-021)
- EP18 Déploiement et exploitation de la bêta (US-110 à US-117 ; US-111 = issue #12 existante)
- EP19 Sécurité, performance et accessibilité (US-118 à US-123)

## Lot 2 — Schéma
- EP05 Import de l'existant (US-022 à US-027)
- EP06 Éditeur de schéma (US-028 à US-036)
- EP07 Contrôle de complétude (US-037 à US-039)
- EP08 Collaboration temps réel et commentaires (US-040 à US-047)
- EP13 Projet d'exemple et parcours bêta (US-078 à US-081)

## Lot 3 — Cycle de vie
- EP09 Validation de l'existant par les équipes (US-048 à US-056)
- EP10 Versions, cibles et différences (US-057 à US-063)
- EP11 Catalogue et liste des composants (US-064 à US-069)
- EP12 Exports (US-070 à US-077)

## Lot 4 — Bêta
- EP14 Retours et mesures d'usage (US-082 à US-087)
- EP15 Gestion des testeurs et export figé (US-088 à US-094)
- EP16 RGPD et pages légales (US-095 à US-101)
- EP17 Application desktop (US-102 à US-109)
- EP20 Documentation testeurs et suivi des modifications (US-124 à US-126)
- EP21 Itérations de maquette pendant la bêta (US-127 à US-131)

## Consignes pour les agents A6 qui travaillent en parallèle

1. **Ne modifier que ses stories.** Un lot ne touche que les entrées `stories` de ses épics (et, si nécessaire, le
   `goal` de ses épics). Les clés, épics, jalons, dépendances et F-ids d'un autre lot ne se changent pas : si un
   changement est nécessaire, le noter dans sa PR et dans une DEC, puis laisser le lot concerné l'appliquer.
2. **Détail hors du YAML (recommandé, DEC-0035).** Écrire chaque story détaillée dans
   `docs/technique/backlog/archive-beta/details/US-NNN.md` (modèle `.github/ISSUE_TEMPLATE/user_story.yml` ou `task.yml`) et remplacer
   `detail: todo` par `detail: docs/technique/backlog/archive-beta/details/US-NNN.md`. Une seule ligne change par story dans le YAML, ce qui
   limite les conflits de fusion entre lots. Le validateur vérifie que le fichier existe. Un `detail` en objet YAML ou en
   texte reste accepté.
3. **Critères d'acceptation au niveau des view-models** (`packages/presenters`, en Node), plus les tests d'intégration
   des routes (autorisation 403/404 comprise) et un pas e2e quand la story ajoute une étape du parcours S1
   (`STACK_ET_ARCHITECTURE.md` §6.3).
4. **Découper plutôt que grossir.** Si une story dépasse M une fois détaillée, la redécouper avec de **nouvelles** clés
   (à partir de US-132, en se coordonnant par ordre de merge comme pour les DEC) et passer l'ancienne clé dans
   `retired` si elle disparaît.
5. **Contrôle avant PR** : `python3 scripts/backlog/validate_backlog.py docs/technique/backlog/archive-beta/BACKLOG_BETA.yaml` (le job requis
   `backlog` le rejoue en CI).
6. **Données** : seulement le jeu fictif « Groupe Norvane » ; aucun nom de testeur ni d'entretien (Q19, dépôt public).
