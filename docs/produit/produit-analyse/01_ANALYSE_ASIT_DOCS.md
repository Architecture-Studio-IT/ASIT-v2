# 01 — Analyse de ASIT_docs : périmètre produit et version bêta-test

Agent A1, 2026-12-16. Analyse seule : aucune décision prise, aucun fichier d'`ASIT_docs` modifié. Destinataires : A3 (architecture), A6 (product owner).

**Lecture.** Marqueurs repris de `ai-memory` : [fait documenté], [déclaré], [hypothèse], [contradiction], [inconnu]. J'ajoute **[inférence A1]** pour mes déductions (jamais une exigence officielle). `D##` = décisions du registre d'ASIT_docs (≠ `DEC-NNNN` d'ASIT-v2). Sources : `AM/` = `ai-memory/` ; `G` = Guide Track Solution (PDF, page) ; `O2-02/` = `Documents_de_travail/02_Obl2_UX_UI/O2-02_Maquettes/` ; `Bilan` = bilan du 16/12/2026. **Les F-ids (F01-F30) sont stables** : à réutiliser tels quels, ajouter à la suite sans renuméroter.

---

## 1. Résumé du produit et personas

1. ASIT (« Architect Studio IT ») : projet de fin d'études Epitech, équipe de 4, suivi par la Track Solution Tech 4 2026/2027. (AM/Organisation)
2. Positionnement public (D41, 08/12/2026) : **designer collaboratif de schémas d'architecture d'infrastructure** : cible dessinée à plusieurs en temps réel, versions conservées, export pour le comité d'architecture. [déclaré] (Bilan §5)
3. Problème : connaître l'existant (infra, middleware, bases, réseau) avant de le faire évoluer. (AM/Livrables O1 §01)
4. Parcours prioritaire (D29) : projet → import de l'existant (export CMDB/tableur) → complétion du schéma → validation par les équipes responsables → cible conçue à plusieurs → liste des composants → dossier avant/après pour le comité. (O2-02/02_Ecrans)
5. Cadrage : pas de gestion documentaire (D30) ; import avant scan réseau (D31) ; versionnage et rangement par projet (D33) ; collaboration temps réel « importante » (D34). Ratifiées le 14/12/2026 [déclaré].
6. Le backlog historique (catalogue, prix live, PDF, user stories v2, MVP « 7 Must ») n'est **plus la base** (D28, D32).
7. Le prix est **indicatif** : le coût final est consolidé par le chef de projet (E06).
8. Les testeurs ne tiendront à tester que sur **schéma fictif** (E04) ; la maquette utilise un jeu fictif « Groupe Norvane ».
9. Maquette v1 produite et validée par l'équipe [déclaré] ; freemium **provisoire** (D09), sans effet sur la bêta.
10. Preuve terrain : 3 entretiens (E01 partiel, E02 et E04 complets), tous dans le même réseau (Cagip) ; aucun architecte infra/réseau interrogé ailleurs. (Bilan §3, §6)

**Personas.** D28 a abandonné ceux du dépôt (Maxime, Sophie, Karim, Saphir, Philippe) : ne pas les utiliser. Officiels : P1-P4 « v0 » de la fiche cible, **hypothèses non sourcées** ; version sourcée attendue avant le 31/03/2027.

| Id | Rôle | Besoin principal | Source |
|---|---|---|---|
| P1 | Architecte infra/SI/réseau (primaire) | Reconstituer l'existant, concevoir la cible, la faire valider, la présenter | AM/Livrables O1 §01 ; vérifié seulement pour des variantes BDD/data |
| P2 | CTO/DSI/resp. infra (secondaire, décideur) | Savoir ce qui existe et ce que coûte l'évolution | idem ; H4 = indice |
| P3 | Intégrateur/ESN/infogérant | À qualifier | [hypothèse] |
| P4 | Admin systèmes/réseaux | À qualifier | [hypothèse] |
| R1 | Équipe responsable d'éléments (sans compte ASIT) | Confirmer/corriger ses éléments en 1 minute sur mobile | maquette E04/E04m |
| R2 | Chef de projet | Reçoit la liste des composants, consolide le coût | E06 ; E02 |
| R3 | Comité d'architecture | Reçoit le dossier avant/après | E07 ; E02 |
| R4 | Bêta-testeur | Membre de la cible, hors équipe, usage autonome | G p. 6-7 |

Organisations visées (hypothèse) : ETI, grands comptes, ESN. Exclus : étudiants, homelab, petites structures SaaS, architectes du bâtiment, équipe et promotion Epitech.

---

## 2. Définition de la version bêta-test

### 2.1 Exigences officielles

| Exigence | Citation / valeur | Source |
|---|---|---|
| Nature | « le produit fonctionnel », mars à mai, 20 personnes, « usage autonome en conditions réelles » ; on cherche « est-ce que la solution sert et qu'on y revient » | G p. 9 |
| Testeurs | « Minimum 20 bêta-testeurs recrutés, intégrés et actifs, extérieurs à l'équipe. » Hors fiche cible = non comptabilisé. | G p. 6 |
| Traçabilité | Par testeur : profil, critères remplis, **canal de recrutement**, **date d'entrée** | G p. 6 |
| Parcours | « ce que le testeur doit faire, dans quel ordre, avec quel accompagnement, sur quelle durée » | G p. 7 |
| Hypothèses | Formulées **avant** lancement (utilité, compréhension, usage répété, valeur perçue) | G p. 7 ; O1-10 |
| Suivi | « qui a effectivement testé, quand, sur quoi, qui a rendu un retour, qui a décroché » | G p. 7 |
| Recueil | « observation, échange direct, formulaire, **mesures d'usage** » ; relance des inactifs « avec trace » | G p. 7 |
| Fiche de résultats | Panel (recrutés / ayant testé / retour / actifs en fin / par canal), hypothèses validée-invalidée-incertaine, retours par thème, problèmes par gravité et fréquence, **tableau modification ↔ retour**, reste à traiter | G p. 7 ; O1-12 |
| Report maquette → produit | « doit se retrouver dans la version développée », montrable « côte-à-côte » | G p. 10 |

### 2.2 Dates

| Date | Événement | Source |
|---|---|---|
| 31/01/2027 | Stratégie de recrutement | Calendrier |
| 15-26/02/2027 | Confirmation **écrite** d'une version testable au 01/03 (tâche O1.055, risque H05) ; gel des hypothèses | O1-10 ; AM/Roadmap |
| **01/03/2027** | Début du bêta-test | Calendrier |
| 31/03/2027 | 20 testeurs recrutés ; personas sourcés | Calendrier |
| ≤ 11/05/2027 | Clôture de la collecte, export figé | O1-10 |
| **31/05/2027** | Fiche de résultats, tableau de bord | Calendrier |

### 2.3 Mesurable dans l'application [inférence A1, d'après G p. 7 et O1-12]

Identité individuelle du testeur (lien avec le registre O1-09/T06, canal, date d'entrée) ; événements d'usage (connexion, étapes atteintes, dernière activité, sessions répétées, fonctionnalités jamais utilisées) ; détection d'inactivité pour relance tracée ; canal de retour intégré dont l'identifiant sert de « retour d'origine » d'une modification ; version du produit dans chaque retour/événement ; export figé à la clôture. Référence : le prototype de la série 1 journalise déjà les clics (CSV). → F19, F20, F21.

---

## 3. Périmètre fonctionnel bêta

Priorités = **propositions A1** (Indispensable bêta : nécessaire au parcours prioritaire ou à une exigence officielle ; Souhaitable ; Après bêta). Écrans de la maquette v1 : E01 Projet (vide), E02 Importer, E03 Compléter, E04 Valider, E04m Confirmation mobile, E05 Cible à plusieurs, E06 Composants, E07 Dossier comité, E01b Projet (fin).

| Id | Fonctionnalité | Persona | Écrans | Priorité | Source |
|---|---|---|---|---|---|
| F01 | Compte, connexion, session ; testeur identifiable | P1-P4, R4 | shell A | Indispensable | [inf. A1] suivi individuel G p. 7 |
| F02 | Projets et dossiers (arborescence, en-tête, membres, inviter) | P1 | E01, E01b | Indispensable | D33 |
| F03 | Import de l'existant CSV/XLSX : correspondance colonnes → champs, aperçu ; « schéma vide » | P1 | E01, E02 | Indispensable | D31 ; E02/E04 |
| F04 | Génération du schéma de l'existant (nœuds, relations, zones sites/clouds, disposition lisible) | P1 | E02→E03 | Indispensable | O2-02/02_Ecrans |
| F05 | Éditeur de schéma : palette, nœuds typés, liens orthogonaux étiquetés, zones, sélection, propriétés, zoom/mini-carte | P1 | E03, E05 | Indispensable | DESIGN.md |
| F06 | Contrôle de complétude : « À compléter » (sans relation, hors support, protocole manquant), « Ajouter un flux » | P1 | E03 | Indispensable | E03 ; critère série 1 |
| F07 | Validation de l'existant par équipes : statut par élément, progression, écarts, réserves, relance ; validation possible avec réserves | P1, R1 | E04 | Indispensable | D29 ; E04 |
| F08 | Confirmation par lien sécurisé sans compte (mobile, 7 jours) | R1 | E04m | Souhaitable (repli : membres invités via F07) | E04m ; G p. 9 mobile |
| F09 | Versions des schémas (existant, cibles, présentée) : table, historique, rangement par projet | P1 | E01b, E05 | Indispensable | D33 |
| F10 | Cible depuis l'existant avec **différences** ajouté/retiré/modifié (jamais la couleur seule), vue superposée ou côte à côte | P1 | E05 | Indispensable | E05 ; D32 |
| F11 | Collaboration temps réel : présence, curseurs nommés, édition simultanée | P1, R4 | E05 | Indispensable, à confirmer (Q2) | D34, D41 ; test à deux |
| F12 | Commentaires sur le schéma | P1 | E05 | Souhaitable | E05 |
| F13 | Liste des composants : statut (nouveau/retiré/réutilisé), référence, critères, quantité, prix catalogue, source du prix, totaux, filtres, bandeau « indicatif » | P1, R2 | E06 | Indispensable | E06 ; E02 |
| F14 | Références et prix catalogue datés et sourcés | P1, R2 | E06 | Souhaitable (jeu limité) ; collecte auto = après | E06 ; D32 |
| F15 | Export XLSX de la liste ; « Envoyer au chef de projet » | P1, R2 | E06 | Indispensable (XLSX) ; envoi souhaitable | E02, E06 |
| F16 | Dossier comité : aperçu 16:9, avant/après, composants, légende, destinataires ; export PPTX, PNG/SVG, PDF | P1, R3 | E07 | Indispensable (format : Q8) | E07 |
| F17 | Figer une version (lecture seule, rangée) | P1 | E07, E01b | Indispensable | D33 ; E07 |
| F18 | Export JSON/CSV des schémas (anti-enfermement) | P1 | non maquetté | Souhaitable | Workshop US-3.3 ; [inf.] |
| F19 | Retours intégrés : formulaire rattaché à testeur, version, étape | R4 | non maquetté | Indispensable | G p. 7 ; O1-12 |
| F20 | Mesures d'usage par testeur, détection d'inactivité, export figé | R4 | non maquetté | Indispensable | G p. 7 ; O1-10 |
| F21 | Gestion des testeurs : accès/invitation, canal, date d'entrée, conformité cible, exclusion équipe, trace des relances (le tableur O1-09 peut rester l'outil de pilotage) | R4, équipe | non maquetté | Indispensable | G p. 6-7 |
| F22 | Projet d'exemple fictif et première utilisation autonome | R4 | E01 | Indispensable | E04 ; G p. 9 ; [inf.] |
| F23 | Rôles minimaux (éditeur, lecteur, invité externe) | P1, R1 | E01, E04m | Souhaitable | Workshop RBAC ; [inf.] |
| F24 | Notifications (relances de validation) | P1, R1 | shell A | Souhaitable | DESIGN.md ; E04 |
| F25 | Droits RGPD en self-service (accès, export, suppression) et information sur les mesures d'usage | R4 | non maquetté | Indispensable | AM/Études §1 ; [inf.] |
| F26 | Scan réseau (sonde) | P1 | non maquetté | Après bêta | D31 ; H3 = indice |
| F27 | Catalogue client + bascule public | P1 | — | Après bêta | E02 |
| F28 | Recherche globale (Ctrl K) | P1 | shell A | Après bêta | DESIGN.md |
| F29 | Journal d'audit, SSO, API publique | P2 | — | Après bêta | Workshop (Could) ; [inf.] |
| F30 | Scraping automatisé des prix, Elasticsearch | — | — | Après bêta | Archi v2 ; D32 |

**Exclus par décision** : gestion/centralisation documentaire (D30) ; marketplace, achat fournisseur, simulation réseau, application mobile native (« Won't » historiques).

---

## 4. Parcours testés en bêta

**État de la source.** `O1-10` est une **structure vide** (v0.1, 18/10/2026) : ni parcours, ni hypothèses H-01…H-06, ni version testable. Ne pas confondre ces H-01…H-06 (bêta) avec les H1-H6 de la fiche cible (problème).

**Parcours par défaut proposé** (à confirmer par A6) = parcours prioritaire S1 étapes 2-7, déjà tâche de test de la série 1 (G p. 10 exige le report maquette → produit) :

| Étape | Le testeur... | F-ids |
|---|---|---|
| 0 Entrée | reçoit un accès, ouvre le projet d'exemple ou crée le sien | F01, F21, F22, F02 |
| 2 Importer | importe un export, vérifie les colonnes, génère le schéma | F03, F04 |
| 3 Compléter | repère l'élément sans relation, ajoute le flux | F05, F06 |
| 4 Valider | demande la validation, repère les écarts, valide avec réserves | F07, F08, F24 |
| 5 Cible | remplace les 2 serveurs les plus anciens ; session à deux | F10, F11, F12, F09 |
| 6 Composants | lit la liste, comprend « indicatif », l'exporte | F13, F14, F15 |
| 7 Comité | fige la version, exporte le dossier, la retrouve | F16, F17, F09 |
| Transverse | donne son avis, est mesuré, exerce ses droits | F19, F20, F25 |

Critères de réussite de la série 1 à reprendre en critères d'acceptation : import réussi ; SRV-MQ-01 repéré et flux ajouté ; écarts vus à l'étape 4 ; différences lisibles ; prix compris comme indicatif ; dossier avant/après + composants exporté sans aide ; version figée retrouvée. (O2-02/02_Ecrans)

---

## 5. Exigences non fonctionnelles

| Domaine | Sources | Statut |
|---|---|---|
| **RGPD** | Données : compte (email, nom, mot de passe haché), logs/IP, projets, cookies techniques ; ni santé ni paiement. Responsable de traitement (comptes), sous-traitant (projets de tiers). Conservation : comptes inactifs 24 mois, logs 12 mois. Droits en self-service, CNIL 72 h, DPA hébergeur. | Plan (AM/Études §1), **non vérifié** |
| Mesures d'usage | Le suivi nominatif des testeurs n'est pas couvert par l'audit de février 2026 | [inf. A1] : informer/consentement, minimum de données |
| **Sensibilité** | Testeurs : données fictives seulement (E04) | [déclaré] |
| **Sécurité** | OWASP Top 10 : RLS + UUID v4 (IDOR), bcrypt coût 12, TLS 1.3/HSTS, Zod + CSP, limitation de débit, JWT 15 min/7 j, 2FA optionnel, logs 12 mois, scan des dépendances ; lien de confirmation valable 7 jours | Plan (AM/Études §3 ; E04m) |
| **Hébergement** | Principe France/UE (D08). **[contradiction C09]** : OVHcloud + Scaleway / OVHcloud seul / « VPS en Suède » / VPS + BDD managée. La souveraineté vient des anciens personas ; aucun document de la cible actuelle ne l'exige | À trancher par A3 |
| **Performance** | Recherche < 50 ms (déclarée), Lighthouse > 90 visé, « ~1000 nœuds » (non sourcé). **Volumes réels [inconnu]** : jeu fictif = 15 éléments / 21 relations | [déclaré] |
| **Accessibilité** | RGAA 4.1.2 AA / WCAG 2.1 AA ; clavier à 100 % du designer avec mode « liste » ; jamais la couleur seule. Maquette : contrastes mesurés, état = icône + libellé + trait. Aucun audit | AM/Études §2 ; DESIGN.md |
| **Web / lourd** | Guide muet. DESIGN.md : « professional desktop web tool », 1440×900, mode clair. E01 recommande une app locale. **Consultation n° 1 : « web ou application installée ? », résultat le 05/01/2027** | [inconnu] jusqu'au 05/01 |
| **Mobile** | Seul E04m ; décision explicite exigée (G p. 9), O2-07 §5 la laisse ouverte | À formaliser |
| **Hors-ligne** | Aucune exigence | [inconnu] |
| **Disponibilité** | VPS unique accepté en MVP ; Uptime Robot ; sauvegardes hebdomadaires, 8 semaines (texte contradictoire C12) ; mode dégradé | Plan |
| **Langue** | Interface 100 % française | DESIGN.md |

---

## 6. Maquette

**État.** v1 du 07/12/2026 : 9 écrans (wireframes puis haute fidélité) + **prototype HTML cliquable** (`O2-02/prototype/v1/index.html`) avec journal des clics exportable. Relue et validée par l'équipe [déclaré, 14/12]. **Non testée** : série 1 du 11 au 22/01/2027 (≥ 5 tests + session à deux), série 2 en mars. v2 le 28/02/2027, v3 le 30/04/2027, chacune seulement à partir d'un blocage observé. Générée par IA (Google Stitch) : écrans de conception tracés, **pas du code de production** (D36). Limites : E04m vérifié en revue seulement ; logo provisoire ; aucune maquette pour F19-F25.

**Design system** (`DESIGN.md`, D37). Style « plan d'architecte », sans dégradé ni illustration, **mode clair seul**. Couleurs : fond `#F4F6FA`, surface `#FFFFFF`, encre `#0F172A`, bordure `#E2E8F0`. **Primaire bleu plan `#1E3A8A`** ; **accent violet `#6D28D9`** réservé à la sélection, à la présence et au badge « Version figée ». États toujours doublés d'icône et libellé : ajouté `#15803D` (+, trait plein), retiré `#B91C1C` (−, tirets, barré), modifié `#B45309` (~/!, double bordure), info `#1D4ED8`. Typographie : Lato ; IBM Plex Mono pour IDs, prix, dates ; corps 14/20. Grille 8 px, rayons 6 px (nœuds 4 px). Deux coquilles : **A** (barre latérale 240 px, barre haute 56 px) et **B** éditeur (rail d'outils 56 px, canevas, mini-carte, inspecteur 320 px). Composants : boutons, puces de statut, tableau (lignes 44 px, prix en mono), nœud 168×60 px, zone en tirets, lien orthogonal 1,5 px, sélection violette, bandeau. Interdits : fonctionnalités absentes des prompts, nom « ITAS ». **Écart** : `O2-07` est une structure vide ; la source effective est `DESIGN.md`.

**UI remplaçable [inférence A1].** Aucune source ne l'énonce. Elle découle de : (1) les itérations v2 (28/02) et v3 (30/04) chevauchent la fenêtre bêta et doivent être reportées dans le produit ; (2) la maquette est du HTML/PNG généré, pas du code de production ; (3) l'identité (logo) est provisoire. Pour A3 : séparer logique métier (modèle de schéma, versions, import, export, temps réel) et présentation ; jetons de design en source unique ; garder E01…E07 comme repères ; permettre la comparaison maquette/produit côte à côte.

---

## 7. Choix techniques documentés (historique, à réévaluer par A3)

Sources : AM/Architecture, D03-D08, D13 ; documents de février-mars 2026, **aucun code**. Ils datent du produit « catalogue + budget + PDF » et précèdent le recadrage d'octobre-décembre.

- Front : React + Next.js 14+ (TypeScript) ; canvas Konva.js (react-konva) ; **compétence Konva déclarée : aucune**.
- Back : monolithe + micro-service scraper **Go** isolé (Docker) + orchestrateur + message broker ; **Go : aucune expérience**.
- Données : PostgreSQL 16 (JSONB, RLS) + Elasticsearch (catalogue) ; Prisma (fichier absent des sources) ; auth JWT + bcrypt ; Zod.
- Exploitation : OVHcloud (à confirmer) ; GitHub Actions → GHCR → SSH + `docker compose` ; Vitest, Playwright ; plan non implémenté.
- Équipe : Scrum, sprints de 3 semaines (2 selon la matrice de risques), Conventional Commits.

**Lacunes au regard du périmètre actuel** [constat A1] : rien sur la co-édition temps réel (F11), l'import CMDB (F03), le versionnage (F09), le diff (F10), l'export PPTX (F16), les liens externes (F08), la télémétrie et le feedback (F19-F21). À l'inverse, scraper, orchestrateur et Elasticsearch servent un catalogue que D32 a sorti du périmètre.

---

## 8. Calendrier contraignant

| Date | Jalon | Effet |
|---|---|---|
| 05/01/2027 | Résultat « web ou installé » | Débloque Q1 |
| 11-22/01 | Tests maquette, série 1 | Valide le parcours et F11 |
| 26/01 | Consultation n° 2 : « quel export en premier » | Arbitre F15/F16/F18 |
| 15-26/02 | **Confirmation écrite d'une version testable** ; gel des hypothèses | Premier point dur |
| 28/02 | Maquette v2 | Le produit doit absorber des changements d'écran |
| **01/03** | **Début du bêta-test** | Déployé, comptes, mesures, feedback prêts |
| 31/03 | 20 testeurs ; série 2 | Capacité ≥ 20 comptes dès mars |
| 30/04 | Maquette v3 + comparatif | Report maquette → produit |
| ≤ 11/05 | Clôture, export figé | |
| 31/05 | Fiche de résultats, synthèse UX | Alimentée par F19/F20 |

**Contradiction** : le planning interne de février 2026 place le MVP en janvier-avril 2027 et les tests utilisateurs en mai-juillet ; la track exige un produit testable au 01/03/2027 (AM/Contradictions §B). La track prime.

---

## 9. Questions ouvertes et contradictions : règle par défaut

| N° | Question | Défaut pour un agent |
|---|---|---|
| Q1 | Web ou installé (résultat le 05/01/2027) | **Web**, sans interdire un habillage desktop ; rien de desktop sans décision écrite |
| Q2 | Périmètre de la co-édition (F11) | Niveau (a) présence + commentaires + versions d'abord ; (b) édition simultanée ensuite, Indispensable sauf si la série 1 l'infirme |
| Q3 | Hébergement (C09) | UE, un seul fournisseur, décision tracée par A3 ; ne pas imposer SecNumCloud |
| Q4 | Parcours et hypothèses H-01…H-06 non écrits | Parcours S1 (§4) ; A6 rédige des hypothèses réfutables avec seuils avant les données |
| Q5 | Planning interne vs track | Calendrier de la track ; version testable visée au 15/02/2027 |
| Q6 | Source des prix (E06) | Jeu de références saisi/importé, daté et sourcé, « indicatif » ; scraping après bêta |
| Q7 | Formats d'import (CSV, XLSX, ServiceNow, iTop, GLPI cités) | CSV/XLSX avec correspondance de colonnes ; connecteurs si un testeur en dépend |
| Q8 | Export PPTX coûteux | Si pas d'arbitrage : PNG/SVG + XLSX d'abord, PPTX ensuite, décision tracée |
| Q9 | Mobile | Limité à F08 ; le reste ordinateur ; à écrire dans O2-07 §5 |
| Q10 | Hors-ligne | Aucun en bêta (risque si Q1 = « installé ») |
| Q11 | Volumes réels inconnus | A3 fixe un objectif de charge explicite, validé en test |
| Q12 | Preuve terrain étroite (2 entretiens, un réseau ; H3/H4/H6 en indice) | Fonctionnalités = hypothèses ; ne pas généraliser E02/E04 |
| Q13 | Mesures d'usage et consentement | Minimum de données, annoncé aux testeurs, UE, conservation limitée, décision tracée |
| Q14 | Données réelles refusées | Ne pas exiger de données réelles ; F22 obligatoire |
| Q15 | « ITAS » dans les anciens documents | Utiliser ASIT (D19) ; signaler tout résidu |
| Q16 | Freemium | Aucun paiement ni plan en bêta |
| Q17 | Personas et MVP historiques | Ne pas utiliser (D28, D32) |
| Q18 | Maquette « validée » mais non testée | Cible de conception provisoire ; étapes et E04m modifiables après série 1 |
| Q19 | Accord de citation (E02 oui ; E01 et E04 non confirmé) | Aucun nom de testeur ou d'entretien dans le produit ni les tickets sans accord écrit ; ASIT-v2 est **public** |

---
*Lu intégralement :* les notes `ai-memory` pertinentes (Produit, Track Solution ×2, Architecture, Registre, Contradictions, Études, Retours, Livrables O1, Organisation, Roadmap, extraits de l'État d'avancement), O1-10, O1-12, O2-07, le Bilan, les 4 fichiers de maquette, G p. 6-10. *Parcourus seulement :* Index, Structure documentaire, Études de marché. *Non vérifié :* existence des fichiers sources cités par `ai-memory`.
