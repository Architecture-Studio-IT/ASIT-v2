# Backlog ASIT-v2 jusqu'à la version bêta-test

Ticket #6 (agent A5), 2026-12-16. Vue lisible de [`BACKLOG_BETA.yaml`](BACKLOG_BETA.yaml), qui reste la **source de
vérité** : en cas d'écart, le YAML fait foi. Les tableaux ci-dessous ont été produits à partir du YAML ; la section
« Synthèse calculée » se régénère avec :

```
python3 -m pip install -r requirements-dev.txt
python3 scripts/backlog/validate_backlog.py docs/technique/backlog/archive-beta/BACKLOG_BETA.yaml --summary
```

Entrées : [`01_ANALYSE_ASIT_DOCS.md`](../../../produit/produit-analyse/01_ANALYSE_ASIT_DOCS.md) (F-ids, parcours S1, calendrier),
[`02_AUDIT_PROTOTYPE.md`](../../../produit/produit-analyse/02_AUDIT_PROTOTYPE.md), [`STACK_ET_ARCHITECTURE.md`](../../architecture/STACK_ET_ARCHITECTURE.md),
[`DEV_SETUP.md`](../../DEV_SETUP.md), [`JOURNAL.md`](../../../decisions/JOURNAL.md) (DEC-0001 à DEC-0032) et l'arborescence réelle
du dépôt après le ticket #5. Décisions de ce plan : **DEC-0033** (jalons), **DEC-0034** (périmètre et reports),
**DEC-0035** (format et contrôle), **DEC-0036** (check `backlog` requis), **DEC-0037** (signature de l'installeur).
Répartition pour la rédaction détaillée (A6) : [`LOTS_A6.md`](LOTS_A6.md).

## 1. Règles de découpage appliquées

- **Une story = une session d'agent** : taille XS, S ou M (points 1, 2, 3) ; aucune L/XL (refusée par le validateur).
  Les gros sujets (éditeur, validation, collaboration, exports) sont découpés en tranches testables.
- **Couches respectées** : chaque story nomme implicitement sa couche par son titre (domaine, module serveur, view-model,
  écran). Les critères d'acceptation seront écrits par A6 au niveau des **view-models** (règle d'or de `CLAUDE.md`).
  Une story « écran » dépend toujours de la story domaine/serveur qui porte la règle.
- **Type** : `story` = valeur visible par un utilisateur (testeur, architecte, équipe, admin) ; `task` = brique technique,
  exploitation ou documentation.
- **Priorité** : P0 = nécessaire à l'ouverture de la bêta (parcours S1 ou exigence officielle de la Track) ; P1 = attendu
  pour une bêta confortable (ou souhaitable A1 à fort effet) ; P2 = livrable pendant la bêta si le temps le permet.
- **Dépendances** (`depends_on`) : sans cycle ; une story ne dépend jamais d'une story d'un jalon plus tardif ni d'une
  priorité plus basse (un P0 ne dépend que de P0). Ces règles sont vérifiées en CI.
- **Clés stables** : `US-NNN` et `EPNN` ne sont jamais renumérotées ni réutilisées ; une story abandonnée passe dans
  `retired` (DEC-0035).
- **Champs pour A7** : `areas` correspond aux labels `area:*` (DEC-0008) ; `issue: 12` sur US-111 signale le ticket
  existant « Image Docker, Compose et Caddy » (à rattacher, pas à recréer) ; `milestone` correspond aux milestones GitHub
  à créer avec le titre et la date ci-dessous.

## 2. Jalons (milestones GitHub)

| Clé | Titre | Échéance | Contenu | Repère du calendrier (A1 §2.2, §8) |
|---|---|---|---|---|
| M1 | M1 Fondations | 2027-01-10 | Socle applicatif, design system et coquilles, comptes, projets, pilote PostgreSQL | Avant la série 1 de tests maquette (11-22/01) |
| M2 | M2 Cœur fonctionnel | 2027-02-01 | Import, éditeur, complétude, **collaboration démontrable fin janvier** (DEC-0014), versions, différences, catalogue, premiers exports, environnement bêta déployé | Consultation « quel export » le 26/01 ; seuil F11 fin janvier |
| M3 | M3 Bêta interne | 2027-02-15 | **Version testable de bout en bout** (parcours S1 étapes 0-7) : validation, liste des composants, dossier comité, retours, mesures, RGPD, testeurs | Version testable visée au 15/02 (Q5) ; confirmation écrite 15-26/02 |
| M4 | M4 Bêta-test | 2027-03-01 | Ouverture : revue de sécurité, test de charge, restauration prouvée, guide testeur, desktop publié, export figé opérationnel | **Début du bêta-test le 01/03** |
| M5 | M5 Bêta en cours | 2027-05-11 | Reports des maquettes v2 (28/02) et v3 (30/04), souhaitables (commentaires, PDF, JSON/CSV, notifications), export figé de clôture | Clôture de la collecte ≤ 11/05 ; fiche de résultats le 31/05 |

## 3. Épics

| Épic | Titre | F-ids | Jalon de fin | Stories | Points | Lot A6 |
|---|---|---|---|---|---|---|
| EP01 | Socle applicatif | — | M1 | 5 | 9 | 1 |
| EP02 | Design system et coquilles d'interface | — | M1 | 5 | 11 | 1 |
| EP03 | Comptes et authentification | F01 | M2 | 6 | 14 | 1 |
| EP04 | Projets, dossiers et membres | F02, F23 | M2 | 5 | 12 | 1 |
| EP05 | Import de l'existant | F03, F04 | M2 | 6 | 15 | 2 |
| EP06 | Éditeur de schéma | F05 | M3 | 9 | 21 | 2 |
| EP07 | Contrôle de complétude | F06 | M2 | 3 | 6 | 2 |
| EP08 | Collaboration temps réel et commentaires | F11, F12 | M5 | 8 | 19 | 2 |
| EP09 | Validation de l'existant par les équipes | F07, F08, F24 | M5 | 9 | 22 | 3 |
| EP10 | Versions, cibles et différences | F09, F10, F17 | M3 | 7 | 16 | 3 |
| EP11 | Catalogue et liste des composants | F13, F14 | M3 | 6 | 14 | 3 |
| EP12 | Exports | F15, F16, F18 | M5 | 8 | 19 | 3 |
| EP13 | Projet d'exemple et parcours bêta | F22 | M4 | 4 | 10 | 2 |
| EP14 | Retours et mesures d'usage | F19, F20 | M5 | 6 | 14 | 4 |
| EP15 | Gestion des testeurs et export figé | F20, F21 | M5 | 7 | 14 | 4 |
| EP16 | RGPD et pages légales | F25 | M4 | 7 | 16 | 4 |
| EP17 | Application desktop | F01 | M5 | 8 | 18 | 4 |
| EP18 | Déploiement et exploitation de la bêta | — | M4 | 8 | 16 | 1 |
| EP19 | Sécurité, performance et accessibilité | — | M4 | 6 | 13 | 1 |
| EP20 | Documentation testeurs et suivi des modifications | — | M4 | 3 | 4 | 4 |
| EP21 | Itérations de maquette pendant la bêta | — | M5 | 5 | 12 | 4 |

## 4. Ordre de réalisation

Les vagues suivent les jalons ; à l'intérieur d'une vague, les pistes sont parallélisables entre agents (elles ne
partagent pas de dépendance directe).

1. **Vague M1 — Fondations** (17 stories).
   - Piste A, socle : US-001 → US-004 ; US-002 → US-003 → US-005 ; US-110 (pilote PostgreSQL et job CI).
   - Piste B, interface : US-006 → US-007 → US-010 → US-008 → US-009.
   - Piste C, comptes et projets : US-011, US-012 → US-013, US-014 → US-017 → US-018.
2. **Vague M2 — Cœur fonctionnel** (43 stories, la plus chargée : 99 points).
   - Piste schéma : US-028 → US-029 → US-030…US-033, US-036 ; complétude US-037 → US-038 → US-039.
   - Piste import : US-022, US-023 → US-024, US-025 → US-026 ; US-027.
   - Piste collaboration (**prioritaire, seuil fin janvier**) : US-040 → US-041 → US-042 → US-043.
   - Piste versions : US-057 → US-058, US-059, US-060 ; US-061 → US-062 ; catalogue US-064 → US-065, US-066 → US-067 ;
     US-068 ; exports US-070, US-072.
   - Piste plateforme : US-015, US-016, US-019, US-020 → US-021 ; US-111 → US-112 → US-113 ; US-118 ; US-095 (textes légaux).
3. **Vague M3 — Bêta interne** (38 stories) : validation US-048 → US-052 ; US-069 → US-071 ; US-073, US-074 ; parcours
   US-078 → US-079 → **US-081 (e2e S1 complet, preuve de la version testable)** ; retours et mesures US-082 → US-086 ;
   testeurs US-088 → US-090 ; RGPD US-096 → US-100 ; desktop US-102 → US-104 ; exploitation US-114 → US-116 ;
   US-119, US-120 ; finitions éditeur US-034, US-035, US-044, US-045, US-063.
4. **Vague M4 — Ouverture** (19 stories) : US-117 (restauration), US-121 (charge), US-122 (RGAA), **US-123 (revue
   OWASP)**, US-124 (guide testeur), US-092 (export figé), US-091 (relances), desktop US-105 → US-107,
   US-109 ; souhaitables à fort effet US-053, US-054, US-055, US-075 ; US-080, US-101, US-125, US-126.
5. **Vague M5 — Pendant la bêta** (14 stories) : maquettes US-127 → US-131 ; souhaitables P2 (US-046, US-047, US-056,
   US-076, US-077, US-087, US-093, US-108) ; US-094 (export figé de clôture, au plus tard le 11/05).

## 5. Chemin critique et risques de délai

Le chemin critique (chaîne de dépendances la plus lourde, en points) **jusqu'à la bêta interne (M3)** est :

US-002 → US-011 → US-017 → US-028 → US-029 → US-033 → US-048 → US-049 → US-050 → US-051 → US-052 → US-081
(12 stories, 32 points).

Il traverse l'API (plateforme, identité, projets), la persistance du schéma, le canevas, puis toute l'**étape 4
« Valider »** et l'e2e du parcours. Conséquences :
- US-028 (persistance du schéma) a 57 stories en aval (17 dépendent directement de US-028 ou US-029) : à attribuer en premier dans M2.
- La validation (EP09) n'a pas de marge : la démarrer dès que US-033, US-020 et US-057 sont mergées.
- Jusqu'à M2, le chemin critique passe par la collaboration (US-041 → US-042 → US-043) : c'est aussi le seuil de
  DEC-0014 (si F11 n'est pas démontrable fin janvier 2027, une DEC bascule sur le mode dégradé US-044).
- M2 porte 99 points en trois semaines : il suppose au moins trois agents en parallèle. Si M2 glisse, les P1 de M2
  (US-015, US-019, US-021, US-027, US-036) passent en M3 avant tout P0.
- Après l'ouverture, le chemin est dicté par les dates de maquette (v2 le 28/02, v3 le 30/04), pas par l'effort.

## 6. Transverse indispensable à une bêta réelle

| Besoin | Stories |
|---|---|
| Authentification, comptes | US-011 à US-016, US-103 (desktop), US-090 (inscription sur invitation) |
| Persistance | US-028 (schémas), US-041 (état Yjs), US-057 (versions), US-110 (PostgreSQL serveur) |
| Import et données catalogue | US-064, US-065 (import CSV, jeu daté et sourcé), US-078 (jeu fictif) |
| Design system issu de la maquette (UI remplaçable) | US-006 à US-010, US-127 à US-131 |
| Retours bêta et télémétrie avec consentement | US-082 à US-087, US-098 (charte acceptée avant tout événement), US-126 |
| Pages légales et RGPD | US-095 à US-101 |
| Packaging, installeur, mise à jour desktop | US-104 à US-108 (mise à jour retenue : electron-updater, DEC-0021) |
| Déploiement de l'environnement bêta | US-111 (issue #12), US-112, US-113, US-114 |
| Sauvegardes | US-115, US-117 |
| Observabilité | US-002 (logs corrélés), US-084 (erreurs client), US-116 (sonde, journaux) |
| Durcissement sécurité | US-104, US-118, US-119, US-123 ; US-055 (liens externes) |
| Documentation testeurs | US-124, US-125 |
| Tests de charge légers et performance | US-036, US-045, US-120, US-121 |
| Accessibilité | US-010, US-035, US-122 |

## 7. Stories par épic

### EP01 — Socle applicatif

Modèle de schéma du domaine, plateforme API, passerelle HTTP client, test-kit et version applicative : la base commune de toutes les stories.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-001 | Définir le modèle de schéma du domaine et son format versionné | task | — | — | P0 | S | M1 |
| US-002 | Doter l'API de sa plateforme commune (erreurs, contrats Zod, OpenAPI, logs) | task | — | — | P0 | S | M1 |
| US-003 | Créer la passerelle HTTP typée du client et sa gestion d'erreurs | task | — | US-002 | P0 | S | M1 |
| US-004 | Enrichir le test-kit (faux adaptateurs, horloge, ids, fixtures fictives) | task | — | US-001 | P0 | S | M1 |
| US-005 | Exposer la version de l'application et la version client minimale | story | — | US-002, US-003 | P0 | XS | M1 |

### EP02 — Design system et coquilles d'interface

Charte DESIGN.md en jetons, composants shadcn/ui, coquilles A et B, textes français et contrôle axe, dans une UI remplaçable.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-006 | Traduire DESIGN.md en jetons de design et thème Tailwind | task | — | — | P0 | S | M1 |
| US-007 | Intégrer shadcn/ui et les composants de base de la charte | task | — | US-006 | P0 | M | M1 |
| US-008 | Mettre en place le routeur et la coquille A (barre latérale, barre haute) | story | — | US-007, US-010 | P0 | S | M1 |
| US-009 | Mettre en place la coquille B de l'éditeur (rail, canevas, inspecteur) | story | — | US-008 | P0 | S | M1 |
| US-010 | Centraliser les textes français et contrôler l'accessibilité de chaque écran | task | — | US-007 | P0 | S | M1 |

### EP03 — Comptes et authentification

Un testeur identifiable : inscription vérifiée, connexion, session, réinitialisation, page Mon compte.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-011 | Intégrer Better Auth et les sessions en base dans le module identity | task | F01 | US-002 | P0 | M | M1 |
| US-012 | Envoyer les emails transactionnels par un port Mailer (SMTP UE) | task | F01 | US-002 | P0 | S | M1 |
| US-013 | Créer un compte et vérifier son adresse email | story | F01 | US-011, US-012, US-008, US-003 | P0 | M | M1 |
| US-014 | Se connecter, se déconnecter et retrouver sa session | story | F01 | US-011, US-008, US-003 | P0 | S | M1 |
| US-015 | Réinitialiser son mot de passe par email | story | F01 | US-012, US-014 | P1 | S | M2 |
| US-016 | Gérer son compte (nom affiché, mot de passe) depuis la page Mon compte | story | F01 | US-014 | P0 | S | M2 |

### EP04 — Projets, dossiers et membres

Ranger les schémas par projet et dossier, inviter des membres et appliquer les rôles projet.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-017 | Créer, renommer et supprimer un projet (module projects) | story | F02 | US-011, US-002 | P0 | M | M1 |
| US-018 | Afficher l'écran Projet (liste, en-tête, état vide) | story | F02 | US-017, US-008, US-003, US-014 | P0 | S | M1 |
| US-019 | Ranger ses projets dans une arborescence de dossiers | story | F02 | US-018 | P1 | S | M2 |
| US-020 | Inviter des membres dans un projet par email | story | F02 | US-018, US-012, US-013 | P0 | M | M2 |
| US-021 | Appliquer les rôles projet propriétaire, éditeur et lecteur | story | F23 | US-020 | P1 | S | M2 |

### EP05 — Import de l'existant

Importer un export CSV/XLSX, faire correspondre les colonnes et générer un schéma lisible (étape 2 du parcours).

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-022 | Lire un fichier CSV ou XLSX en lignes normalisées | task | F03 | US-001 | P0 | M | M2 |
| US-023 | Proposer la correspondance entre colonnes et champs du schéma | story | F03 | US-001 | P0 | S | M2 |
| US-024 | Générer le schéma de l'existant à partir des lignes importées | story | F04 | US-023 | P0 | M | M2 |
| US-025 | Disposer automatiquement le schéma avec elkjs (zones, liens orthogonaux) | task | F04 | US-001 | P0 | M | M2 |
| US-026 | Importer un export d'inventaire depuis l'écran Importer (colonnes, aperçu) | story | F03, F04 | US-022, US-023, US-024, US-025, US-028, US-018 | P0 | M | M2 |
| US-027 | Démarrer un projet avec un schéma vide | story | F03 | US-028, US-018 | P1 | XS | M2 |

### EP06 — Éditeur de schéma

Compléter et modifier le schéma : palette, nœuds typés, liens orthogonaux, zones, inspecteur, clavier, fluidité à 300 nœuds.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-028 | Enregistrer et charger un schéma par l'API (module diagrams) | story | F05 | US-001, US-017, US-003 | P0 | M | M2 |
| US-029 | Afficher le schéma dans le canevas (nœuds typés, zones, liens, mini-carte) | story | F05 | US-028, US-009 | P0 | M | M2 |
| US-030 | Ajouter des éléments depuis la palette et les déplacer | story | F05 | US-029 | P0 | S | M2 |
| US-031 | Créer, étiqueter et supprimer des liens entre éléments | story | F05 | US-029 | P0 | S | M2 |
| US-032 | Créer des zones (site, cloud, réseau) et y ranger des éléments | story | F05 | US-029 | P0 | S | M2 |
| US-033 | Modifier les propriétés d'un élément dans l'inspecteur | story | F05 | US-029 | P0 | S | M2 |
| US-034 | Annuler et rétablir ses dernières modifications | story | F05 | US-030, US-031 | P1 | S | M3 |
| US-035 | Éditer le schéma au clavier et par le mode liste accessible | story | F05 | US-030, US-031, US-033 | P1 | M | M3 |
| US-036 | Mesurer la fluidité de l'éditeur sur 300 nœuds et 500 liens | task | F05 | US-029 | P1 | S | M2 |

### EP07 — Contrôle de complétude

Repérer les éléments à compléter et ajouter le flux manquant (étape 3 du parcours).

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-037 | Détecter les éléments à compléter dans le domaine | story | F06 | US-001 | P0 | S | M2 |
| US-038 | Afficher le panneau « À compléter » et cibler l'élément concerné | story | F06 | US-037, US-029 | P0 | S | M2 |
| US-039 | Ajouter un flux manquant depuis le panneau de complétude | story | F06 | US-038, US-031 | P0 | S | M2 |

### EP08 — Collaboration temps réel et commentaires

Concevoir la cible à plusieurs : édition simultanée Yjs, présence, mode dégradé, puis commentaires.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-040 | Encoder un schéma en document Yjs et le décoder (codec diagram-sync) | task | F11 | US-001 | P0 | M | M2 |
| US-041 | Héberger la collaboration Hocuspocus dans l'API (authentification, persistance) | task | F11 | US-040, US-028, US-014 | P0 | M | M2 |
| US-042 | Éditer un schéma à plusieurs en temps réel | story | F11 | US-041, US-029 | P0 | M | M2 |
| US-043 | Voir la présence et les curseurs nommés des collaborateurs | story | F11 | US-042 | P0 | S | M2 |
| US-044 | Basculer en mode dégradé REST quand la collaboration est coupée | story | F11 | US-042 | P1 | XS | M3 |
| US-045 | Vérifier cinq éditeurs simultanés sur un même schéma | task | F11 | US-041 | P1 | S | M3 |
| US-046 | Commenter un élément du schéma | story | F12 | US-028, US-029, US-020 | P2 | M | M5 |
| US-047 | Répondre à un commentaire et le marquer comme résolu | story | F12 | US-046 | P2 | S | M5 |

### EP09 — Validation de l'existant par les équipes

Faire confirmer l'existant par les équipes responsables, suivre les écarts et valider avec réserves (étape 4 du parcours).

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-048 | Attribuer les éléments du schéma à des équipes responsables | story | F07 | US-033, US-023 | P0 | S | M3 |
| US-049 | Demander la validation de l'existant aux équipes (module validation) | story | F07 | US-048, US-020, US-012, US-057 | P0 | M | M3 |
| US-050 | Confirmer ou corriger ses éléments en tant qu'équipe invitée | story | F07 | US-049 | P0 | M | M3 |
| US-051 | Suivre la progression, les écarts et les réserves de la validation | story | F07 | US-050 | P0 | M | M3 |
| US-052 | Valider l'existant avec réserves | story | F07 | US-051 | P0 | S | M3 |
| US-053 | Relancer une équipe par email et tracer la relance | story | F07, F24 | US-051, US-012 | P1 | S | M4 |
| US-054 | Confirmer ses éléments sur mobile par un lien sécurisé sans compte | story | F08 | US-050 | P1 | M | M4 |
| US-055 | Révoquer un lien de confirmation et limiter son usage (7 jours, débit) | story | F08 | US-054 | P1 | S | M4 |
| US-056 | Afficher les notifications de validation dans la coquille | story | F24 | US-049 | P2 | S | M5 |

### EP10 — Versions, cibles et différences

Versionner, figer, créer une cible depuis l'existant et lire les différences sans dépendre de la couleur (étapes 5 et 7).

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-057 | Enregistrer une version d'un schéma et consulter son historique | story | F09 | US-028 | P0 | M | M2 |
| US-058 | Afficher la table des versions du projet (existant, cibles, présentée) | story | F09 | US-057, US-018 | P0 | S | M2 |
| US-059 | Figer une version en lecture seule | story | F17 | US-057 | P0 | S | M2 |
| US-060 | Créer une cible à partir d'une version de l'existant | story | F10 | US-057 | P0 | S | M2 |
| US-061 | Calculer les différences entre deux schémas dans le domaine | story | F10 | US-001 | P0 | S | M2 |
| US-062 | Afficher les différences ajouté, retiré, modifié dans l'éditeur | story | F10 | US-061, US-060, US-029 | P0 | M | M2 |
| US-063 | Comparer l'existant et la cible côte à côte | story | F10 | US-062 | P1 | S | M3 |

### EP11 — Catalogue et liste des composants

Associer des références datées et sourcées aux éléments et produire la liste des composants indicative (étape 6).

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-064 | Créer le catalogue de références et de prix datés et sourcés (module catalog) | task | F14 | US-002 | P0 | M | M2 |
| US-065 | Importer un catalogue CSV et constituer le jeu de références d'exemple | task | F14 | US-064 | P0 | S | M2 |
| US-066 | Rechercher une référence dans le catalogue | story | F14 | US-064 | P0 | S | M2 |
| US-067 | Associer une référence du catalogue à un élément du schéma | story | F13 | US-066, US-033 | P0 | S | M2 |
| US-068 | Construire la liste des composants dans le domaine (statuts, quantités, totaux) | story | F13 | US-061 | P0 | S | M2 |
| US-069 | Afficher la liste des composants (filtres, totaux, bandeau « indicatif ») | story | F13 | US-068, US-067, US-060, US-018 | P0 | M | M3 |

### EP12 — Exports

Exporter la liste (XLSX) et le dossier comité (PNG/SVG, puis PPTX, puis PDF), plus JSON/CSV, depuis le modèle (étapes 6 et 7).

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-070 | Enregistrer un fichier exporté depuis le navigateur (port FileSaver) | task | — | — | P0 | XS | M2 |
| US-071 | Exporter la liste des composants en XLSX | story | F15 | US-069, US-070 | P0 | S | M3 |
| US-072 | Rendre un schéma en SVG depuis le modèle (légende, différences) | task | F16 | US-001, US-061 | P0 | M | M2 |
| US-073 | Exporter un schéma en PNG et en SVG | story | F16 | US-072, US-070 | P0 | S | M3 |
| US-074 | Préparer le dossier comité (aperçu 16:9, avant/après, composants) | story | F16 | US-072, US-068, US-059 | P0 | M | M3 |
| US-075 | Exporter le dossier comité en PPTX | story | F16 | US-074 | P1 | M | M4 |
| US-076 | Exporter le dossier comité en PDF | story | F16 | US-074 | P2 | M | M5 |
| US-077 | Exporter un schéma en JSON versionné et en CSV | story | F18 | US-070, US-001 | P2 | S | M5 |

### EP13 — Projet d'exemple et parcours bêta

Permettre une première utilisation autonome sur le jeu fictif « Groupe Norvane » et prouver le parcours S1 de bout en bout.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-078 | Constituer le jeu fictif « Groupe Norvane » (import, schéma, catalogue) | task | F22 | US-004, US-024, US-065 | P0 | S | M3 |
| US-079 | Ouvrir un projet d'exemple fictif dès la première connexion | story | F22 | US-078, US-018, US-057 | P0 | S | M3 |
| US-080 | Guider la première utilisation par les étapes du parcours | story | F22 | US-079 | P1 | M | M4 |
| US-081 | Couvrir le parcours S1 complet en e2e web (étapes 0 à 7, axe) | task | — | US-026, US-039, US-043, US-052, US-062, US-069, US-071, US-074, US-079 | P0 | M | M3 |

### EP14 — Retours et mesures d'usage

Recueillir les retours intégrés (FB-<n>) et les événements d'usage nominatifs consentis, détecter l'inactivité.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-082 | Recevoir les événements d'usage par lots (module telemetry) | task | F20 | US-002, US-011 | P0 | S | M3 |
| US-083 | Émettre les événements d'usage du parcours après acceptation de la charte | story | F20 | US-082, US-003, US-098 | P0 | M | M3 |
| US-084 | Capturer les erreurs du client | story | F20 | US-083 | P1 | S | M3 |
| US-085 | Donner son avis depuis n'importe quel écran (retour FB-<n>) | story | F19 | US-002, US-008, US-014, US-005 | P0 | M | M3 |
| US-086 | Lister les testeurs inactifs depuis N jours | story | F20 | US-083, US-089 | P0 | S | M3 |
| US-087 | Joindre une capture d'écran à un retour | story | F19 | US-085 | P2 | S | M5 |

### EP15 — Gestion des testeurs et export figé

Tenir le panel (canal, date d'entrée, conformité), contrôler l'accès, tracer les relances et produire l'export figé.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-088 | Ouvrir l'espace d'administration réservé au rôle admin | story | F21 | US-014, US-008 | P0 | S | M3 |
| US-089 | Enregistrer les testeurs (canal, date d'entrée, conformité, exclusion équipe) | story | F21 | US-088 | P0 | M | M3 |
| US-090 | Réserver l'inscription aux testeurs invités | story | F21 | US-089, US-013 | P0 | S | M3 |
| US-091 | Tracer les relances des testeurs inactifs | story | F21 | US-089, US-086 | P1 | S | M4 |
| US-092 | Produire l'export figé de la bêta (CSV horodatés, SHA-256) | task | F20, F21 | US-082, US-085, US-089 | P0 | S | M4 |
| US-093 | Afficher le tableau de bord de suivi du panel | story | F21 | US-089, US-083, US-085 | P2 | S | M5 |
| US-094 | Produire et archiver l'export figé de clôture de la bêta | task | F21 | US-092 | P0 | XS | M5 |

### EP16 — RGPD et pages légales

Informer, recueillir le consentement à la charte, permettre l'export et la suppression des données, purger, tenir le registre.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-095 | Rédiger la charte bêta, la politique de confidentialité et les mentions légales | task | F25 | — | P0 | S | M2 |
| US-096 | Tenir le registre des traitements et la liste des sous-traitants | task | F25 | — | P0 | S | M3 |
| US-097 | Publier les pages légales accessibles sans compte | story | F25 | US-095, US-008 | P0 | S | M3 |
| US-098 | Accepter la charte bêta à l'inscription et à chaque nouvelle version | story | F25 | US-095, US-013 | P0 | S | M3 |
| US-099 | Exporter toutes ses données personnelles en JSON | story | F25 | US-016, US-017, US-028, US-082, US-085 | P0 | M | M3 |
| US-100 | Supprimer son compte et les projets dont on est seul propriétaire | story | F25 | US-016, US-017, US-028, US-082, US-085 | P0 | M | M3 |
| US-101 | Purger automatiquement les données arrivées à échéance | task | F25 | US-082, US-011 | P1 | S | M4 |

### EP17 — Application desktop

Livrer le même produit en Electron : fichiers natifs, connexion sécurisée, durcissement, mises à jour, installeurs.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-102 | Ouvrir et enregistrer des fichiers par les dialogues natifs du desktop | story | — | US-070 | P1 | S | M3 |
| US-103 | Se connecter depuis l'application desktop (jeton chiffré par safeStorage) | story | F01 | US-014 | P1 | M | M3 |
| US-104 | Durcir l'application Electron (fuses, navigation, liens externes) | task | — | — | P0 | S | M3 |
| US-105 | Proposer la mise à jour quand la version du client est trop ancienne | story | — | US-005, US-103 | P1 | S | M4 |
| US-106 | Publier l'installeur sur GitHub Releases avec mise à jour automatique | task | — | US-105, US-104 | P1 | M | M4 |
| US-107 | Signer l'installeur Windows | task | — | US-106 | P1 | S | M4 |
| US-108 | Construire et publier l'AppImage Linux | task | — | US-106 | P2 | S | M5 |
| US-109 | Couvrir connexion, import et export en e2e desktop | task | — | US-102, US-103, US-081 | P1 | S | M4 |

### EP18 — Déploiement et exploitation de la bêta

Environnement bêta OVHcloud (Compose, Caddy, PostgreSQL), déploiement continu, emails, sauvegardes, supervision, restauration.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-110 | Brancher PostgreSQL serveur et rejouer l'intégration sur PostgreSQL 19 en CI | task | — | US-002 | P0 | S | M1 |
| US-111 | Construire l'image Docker, le Compose et le Caddyfile de la bêta (issue #12) | task | — | US-110 | P0 | M | M2 |
| US-112 | Provisionner le VPS OVHcloud, le domaine et le TLS | task | — | US-111 | P0 | S | M2 |
| US-113 | Déployer automatiquement l'environnement bêta depuis main | task | — | US-111, US-112 | P0 | S | M2 |
| US-114 | Configurer le prestataire d'emails UE en production (SPF, DKIM) | task | — | US-112, US-012 | P0 | XS | M3 |
| US-115 | Sauvegarder chaque jour la base chiffrée vers Object Storage | task | — | US-112 | P0 | S | M3 |
| US-116 | Superviser la disponibilité et les journaux (sonde, IP masquée, rotation) | task | — | US-113 | P0 | S | M3 |
| US-117 | Tester la restauration d'une sauvegarde et rédiger le runbook d'exploitation | task | — | US-115, US-116 | P0 | S | M4 |

### EP19 — Sécurité, performance et accessibilité

Durcir l'API, prouver l'autorisation de chaque route, mesurer les objectifs de charge (DEC-0024) et auditer RGAA avant l'ouverture.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-118 | Durcir l'API (CSP, limitation de débit, contrôle d'origine) | task | — | US-011 | P0 | S | M2 |
| US-119 | Vérifier l'autorisation de chaque route par une matrice de tests | task | — | US-017, US-028, US-049, US-057, US-064, US-085 | P0 | S | M3 |
| US-120 | Mesurer les objectifs de performance du domaine, de l'import et du catalogue | task | — | US-037, US-061, US-068, US-026, US-066 | P1 | S | M3 |
| US-121 | Tester la charge de l'environnement bêta (60 comptes, 5 éditeurs) | task | — | US-113, US-045 | P1 | S | M4 |
| US-122 | Auditer l'accessibilité RGAA du parcours et corriger les écarts | task | — | US-081 | P1 | M | M4 |
| US-123 | Mener la revue de sécurité OWASP avant l'ouverture de la bêta | task | — | US-118, US-119, US-113, US-104 | P0 | S | M4 |

### EP20 — Documentation testeurs et suivi des modifications

Guide du testeur, notes de version et traçabilité modification ↔ retour exigée par la fiche de résultats.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-124 | Rédiger le guide du testeur (accès, parcours, retours, droits) | task | — | US-081, US-097 | P0 | S | M4 |
| US-125 | Publier les notes de version et la liste des problèmes connus | task | — | US-005 | P1 | XS | M4 |
| US-126 | Relier chaque modification de bêta à son retour d'origine dans les PR | task | — | US-085 | P1 | XS | M4 |

### EP21 — Itérations de maquette pendant la bêta

Reporter les maquettes v2 et v3 dans le produit et produire le comparatif côte à côte exigé par la Track.

| Clé | Titre | Type | F-ids | Dépend de | Prio | Taille | Jalon |
|---|---|---|---|---|---|---|---|
| US-127 | Analyser les écarts entre la maquette v2 et le produit | task | — | US-081 | P1 | S | M5 |
| US-128 | Reporter la maquette v2 dans les jetons et les composants | story | — | US-127 | P1 | M | M5 |
| US-129 | Analyser les écarts entre la maquette v3 et le produit | task | — | US-128 | P1 | S | M5 |
| US-130 | Reporter la maquette v3 dans les jetons et les composants | story | — | US-129 | P1 | M | M5 |
| US-131 | Produire le comparatif côte à côte maquette / produit | task | — | US-130 | P1 | S | M5 |

## 8. Synthèse calculée (sortie de `--summary`)

- Épics : 21 ; stories : 131

| Jalon | Stories | Points (XS=1, S=2, M=3) |
|---|---|---|
| M1 | 17 | 37 |
| M2 | 43 | 99 |
| M3 | 38 | 87 |
| M4 | 19 | 41 |
| M5 | 14 | 31 |

| Priorité | Stories |
|---|---|
| P0 | 89 |
| P1 | 34 |
| P2 | 8 |

| Épic | Stories | Points |
|---|---|---|
| EP01 | 5 | 9 |
| EP02 | 5 | 11 |
| EP03 | 6 | 14 |
| EP04 | 5 | 12 |
| EP05 | 6 | 15 |
| EP06 | 9 | 21 |
| EP07 | 3 | 6 |
| EP08 | 8 | 19 |
| EP09 | 9 | 22 |
| EP10 | 7 | 16 |
| EP11 | 6 | 14 |
| EP12 | 8 | 19 |
| EP13 | 4 | 10 |
| EP14 | 6 | 14 |
| EP15 | 7 | 14 |
| EP16 | 7 | 16 |
| EP17 | 8 | 18 |
| EP18 | 8 | 16 |
| EP19 | 6 | 13 |
| EP20 | 3 | 4 |
| EP21 | 5 | 12 |

Chemins critiques (chaîne de dépendances la plus lourde en points), cumulés jusqu'à chaque jalon :

- jusqu'à M1 (6 stories, 13 points) : US-006 (S) → US-007 (M) → US-010 (S) → US-008 (S) → US-014 (S) → US-018 (S)
- jusqu'à M2 (7 stories, 19 points) : US-002 (S) → US-011 (M) → US-017 (M) → US-028 (M) → US-041 (M) → US-042 (M) → US-043 (S)
- jusqu'à M3 (12 stories, 32 points) : US-002 (S) → US-011 (M) → US-017 (M) → US-028 (M) → US-029 (M) → US-033 (S) → US-048 (S) → US-049 (M) → US-050 (M) → US-051 (M) → US-052 (S) → US-081 (M)
- jusqu'à M4 (13 stories, 35 points) : US-002 (S) → US-011 (M) → US-017 (M) → US-028 (M) → US-029 (M) → US-033 (S) → US-048 (S) → US-049 (M) → US-050 (M) → US-051 (M) → US-052 (S) → US-081 (M) → US-122 (M)
- jusqu'à M5 (17 stories, 44 points) : US-002 (S) → US-011 (M) → US-017 (M) → US-028 (M) → US-029 (M) → US-033 (S) → US-048 (S) → US-049 (M) → US-050 (M) → US-051 (M) → US-052 (S) → US-081 (M) → US-127 (S) → US-128 (M) → US-129 (S) → US-130 (M) → US-131 (S)

| F-id | Priorité A1 | Stories |
|---|---|---|
| F01 | indispensable | US-011, US-012, US-013, US-014, US-015, US-016, US-103 |
| F02 | indispensable | US-017, US-018, US-019, US-020 |
| F03 | indispensable | US-022, US-023, US-026, US-027 |
| F04 | indispensable | US-024, US-025, US-026 |
| F05 | indispensable | US-028, US-029, US-030, US-031, US-032, US-033, US-034, US-035, US-036 |
| F06 | indispensable | US-037, US-038, US-039 |
| F07 | indispensable | US-048, US-049, US-050, US-051, US-052, US-053 |
| F08 | souhaitable | US-054, US-055 |
| F09 | indispensable | US-057, US-058 |
| F10 | indispensable | US-060, US-061, US-062, US-063 |
| F11 | indispensable | US-040, US-041, US-042, US-043, US-044, US-045 |
| F12 | souhaitable | US-046, US-047 |
| F13 | indispensable | US-067, US-068, US-069 |
| F14 | souhaitable | US-064, US-065, US-066 |
| F15 | indispensable | US-071 |
| F16 | indispensable | US-072, US-073, US-074, US-075, US-076 |
| F17 | indispensable | US-059 |
| F18 | souhaitable | US-077 |
| F19 | indispensable | US-085, US-087 |
| F20 | indispensable | US-082, US-083, US-084, US-086, US-092 |
| F21 | indispensable | US-088, US-089, US-090, US-091, US-092, US-093, US-094 |
| F22 | indispensable | US-078, US-079, US-080 |
| F23 | souhaitable | US-021 |
| F24 | souhaitable | US-053, US-056 |
| F25 | indispensable | US-095, US-096, US-097, US-098, US-099, US-100, US-101 |
| F26 | apres | reportée (DEC-0034) |
| F27 | apres | reportée (DEC-0034) |
| F28 | apres | reportée (DEC-0034) |
| F29 | apres | reportée (DEC-0034) |
| F30 | apres | reportée (DEC-0034) |

## 9. Éléments reportés après la bêta (DEC-0034)

| Élément | Origine | Raison |
|---|---|---|
| F26 Scan réseau (sonde) | A1 « Après bêta », D31 | Import avant scan |
| F27 Catalogue client et bascule public | A1 « Après bêta » | Jeu de références limité en bêta (F14) |
| F28 Recherche globale (Ctrl K) | A1 « Après bêta » | Hors parcours S1 |
| F29 Journal d'audit, SSO, API publique | A1 « Après bêta » | Non nécessaire à 20 testeurs |
| F30 Scraping automatisé des prix, Elasticsearch | A1, DEC-0015, DEC-0017 | Collecte automatique hors bêta |
| « Envoyer au chef de projet » (partie de F15) | A1 « envoi souhaitable » | L'export XLSX (US-071) se transmet par les moyens habituels de l'utilisateur ; un envoi serveur imposerait le stockage de fichiers |
| Centre de notifications complet (partie de F24) | A1 « Souhaitable » | Couvert par la relance email (US-053) et une liste dans la coquille (US-056, P2) ; pas de notifications push ni de préférences |
| 2FA | DEC-0018 | Plugin Better Auth après la bêta |
| macOS desktop | DEC-0011 | Compte Apple et notarisation requis |
| Hors-ligne | DEC-0024 | Architecture prête, non livré |
| Connecteurs ServiceNow, iTop, GLPI | A1 Q7 | CSV/XLSX seulement, sauf si un testeur en dépend (nouvelle DEC) |
| Import d'un schéma JSON exporté | — | L'export JSON (US-077) suffit à l'anti-enfermement |
| Restauration d'une version antérieure | — | Une cible se crée depuis n'importe quelle version (US-060) |
