# Normes des schémas d'architecture et principes du designer ASIT

Ticket #17 (N1), 2026-12-17, révisé par le ticket #68 le 2027-01-01. Décisions : DEC-0038, précisée par DEC-0067.

**Ce que disent les normes, avec les références exactes : [audit des normes](AUDIT_NORMES.md).** Il fait foi en cas de différence avec cette page, qui garde les choix de produit. Les points marqués **[exp.]** sont de l'expérience générale des outils de schéma, sans source.

## 1. Types de schémas qu'ASIT doit produire

**Confirmation** : deux familles, plus une règle de lecture « existant / cible ».
- **Schéma réseau / infrastructure** (nœuds : serveur, switch, routeur, pare-feu, stockage, base ; liens avec protocole ; zones site, VLAN, DMZ, cloud). Il correspond à la vue « infrastructure » de la cartographie ANSSI et à la couche Technologie d'ArchiMate.
- **Schéma fonctionnel / applicatif** (applications, middleware, bases, services cloud, flux entre eux, déployés sur des nœuds). Il correspond à la vue « applicative » ANSSI et à la couche Application d'ArchiMate.
- **Correction** : le « physique » (baies, câblage, ports) n'est PAS un type à produire en bêta. La bêta dessine de l'infrastructure **logique** (L2/L3 : sites, VLAN, sous-réseaux, flux) ; le physique est seulement un attribut (site, baie) d'un nœud.
- **Existant vs cible** n'est pas un type de schéma : c'est une **version** d'un même schéma (F09, F10), comparée par différences (ajouté / retiré / modifié).

| Norme | Vue de référence | Ce qu'elle montre | Public |
|---|---|---|---|
| ANSSI, *Cartographie du SI* (2018) : six vues (écosystème, métier, applicative, administration, infrastructure logique, infrastructure physique), chacune avec un objet « pivot » qui la relie aux voisines | Applicative ; infrastructure logique | Applications et leurs échanges ; réseaux, zones, équipements | RSSI, architectes, auditeurs |
| ArchiMate 3.x (The Open Group) | Viewpoints « Application structure » et « Technology » | Applications mappées sur la technologie ; nœuds, équipements, logiciels système, réseaux de communication, chemins, lieux | Architectes d'entreprise, comités |
| C4 (c4model.com) | Diagramme de conteneurs ; diagramme de déploiement | Applications/bases (conteneurs) et leur déploiement ; titre + légende obligatoires | Équipes de développement, comités |
| UML déploiement | Diagramme de déploiement | Artefacts sur nœuds, liaisons de communication | Développeurs |
| Pratique réseau (logique vs physique) | Logique : sous-réseaux, VLAN, routage ; physique : câblage | Voir §3 | Exploitants réseau |

## 2. Norme retenue par vue

| Vue ASIT | Norme retenue | Justification | Non retenu |
|---|---|---|---|
| Réseau (infra logique) | **ANSSI « infrastructure logique »** pour le découpage (quoi montrer) + **ArchiMate Technology** pour le vocabulaire (Node, Device, Communication Network, Location) + conventions réseau usuelles pour zones/VLAN | Audience : comités d'architecture et DSI français ; l'ANSSI est la référence publique FR, ArchiMate est la notation formelle la plus répandue des comités (The Open Group). Ces deux normes se recoupent sans conflit : les « zones » ANSSI sont des Communication Networks / Locations ArchiMate. | Vue physique (câblage) : coût élevé, aucun besoin cité par les entretiens. |
| Fonctionnel (applicatif) | **Modèle C4 niveau « conteneurs »** pour le dessin (boîte = nom + type + technologie ; flèche = protocole), vocabulaire **ANSSI « applicative »** | C4 s'apprend en dix minutes (exigence « simple pour une équipe étudiante »), exige titre et légende, fonctionne sans iconographie propriétaire. ArchiMate Application complet demande ~15 types d'éléments : trop pour la bêta. | UML complet ; ArchiMate Application complet ; TOGAF (cadre de méthode, pas de notation de schéma, sans objet ici). |
| Cohérence des deux | Le **pivot** : un serveur du réseau héberge une application du fonctionnel (lien « déployé sur »), idée directe de l'objet pivot ANSSI et de la relation application ↔ nœud d'ArchiMate | Un même élément visible dans les deux vues (cf. §4) | Deux schémas indépendants sans lien. |

Hors périmètre bêta (cité pour mémoire) : vues écosystème, métier, administration ANSSI ; couche Business et Motivation d'ArchiMate ; export ArchiMate Exchange Format.
**Important** : ASIT n'affirme aucune conformité. Il s'**inspire** du découpage de l'ANSSI et du modèle C4 ; la légende de chaque schéma l'indique (« notation propre à ASIT, inspirée de… »). Ce document mentionne ArchiMate pour situer le vocabulaire, mais son texte n'a pas pu être ouvert : ces rapprochements ne sont pas vérifiés et ArchiMate n'est plus cité dans la légende (DEC-0067).

## 3. Vocabulaire graphique minimal

### 3.1 Vue réseau
- **Nœuds** (8) : serveur, switch, routeur, pare-feu, stockage, poste/équipement terminal, internet/WAN, passerelle cloud. Attributs affichés : nom, type, IP principale si connue ; le reste en panneau de propriétés.
- **Liens** : un lien relie deux nœuds. Attributs : **protocole** (obligatoire pour le contrôle de complétude F06), port, débit, **sens du flux** (aucun / une flèche / deux), VLAN porté (trunk ou access). Étiquette sur le lien : `protocole:port`.
- **Conteneurs / zones** : site (cadre), cloud (cadre), VLAN ou sous-réseau (cadre avec ID, nom, CIDR), DMZ (cadre). Imbrication autorisée : site > sous-réseau > nœud. Les sources réseau recommandent d'étiqueter les zones (interne, DMZ, invités, partenaires) et d'y mettre ID + nom + sous-réseau des VLAN ; une table VLAN peut être jointe en légende.
- **Ce qu'on n'affiche pas** sur cette vue : ports de switch, câblage physique. L'ANSSI sépare vue logique et vue physique. Le modèle et les caractéristiques d'un équipement, eux, font partie de la vue logique de l'ANSSI : ils peuvent être affichés.

### 3.2 Vue fonctionnelle
- **Nœuds** (6) : application, service/middleware (bus, ETL, API gateway), base de données, service cloud (SaaS/PaaS), acteur ou système externe, groupe fonctionnel (domaine).
- **Liens** : flux avec **protocole/format** (REST, SQL, AMQP, fichier…), **sens** (obligatoire), nature (synchrone / asynchrone → trait plein / pointillé), fréquence ou volume (facultatif).
- **Conteneurs** : domaine fonctionnel, site/cloud de déploiement (lien « déployé sur » vers un nœud de la vue réseau).

### 3.3 Obligatoire sur tout schéma (C4 : titre + légende)
Titre (type de vue + périmètre), **version et date**, **auteur**, **légende** (formes, styles de trait, couleurs, mention de la notation). C4 le formule ainsi : chaque diagramme a un titre et une légende, même avec UML ou ArchiMate, parce que le lecteur ne connaît pas forcément la notation. Une légende absente fait considérer le schéma comme incomplet (sources réseau).

### 3.4 Couleur et forme
- **Jamais la couleur seule** (déjà dans `DESIGN.md` : états ajouté/retiré/modifié = couleur + icône + style de bordure). Le type de nœud est porté par **icône + forme + libellé**, la couleur n'est qu'un renfort.
- Zones : pourtour distinct (plein, tireté, pointillé) + libellé en coin ; la couleur de fond est neutre et claire (contraste du texte conservé, export PowerPoint).
- Trait plein = flux nominal ; pointillé = secours ou asynchrone ; épais = lien d'agrégation/trunk. Définis dans la légende (les sources notent que les pointillés ont des sens variables : il faut les définir).

## 4. Ce qui fait un bon designer de schéma

Références : draw.io, Lucidchart, Excalidraw, Visio, Cloudcraft/Hava, outils ArchiMate. Faute de source primaire consultée sur leurs fonctions, le classement est une recommandation **[exp.]** adaptée à la stack (React Flow fournit nativement fond à grille, MiniMap, zoom, et se couple à elkjs, d'après reactflow.dev).

| Fonction | Classe | Remarque |
|---|---|---|
| Palette par vue (glisser-déposer) + types de nœuds typés | **Indispensable démo** | Palette = types de §3 seulement |
| Panneau de propriétés (nom, type, protocole, port…) | **Indispensable démo** | Nécessaire aux attributs du §3 |
| Liens connectés qui suivent les nœuds, étiquetés | **Indispensable démo** | Natif React Flow |
| Zones/conteneurs avec imbrication (nœud glissé dans un site) | **Indispensable démo** | Nœuds parents React Flow |
| Zoom, déplacement, mini-carte | **Indispensable démo** | Natif React Flow |
| Disposition automatique (elkjs) à l'import | **Indispensable démo** | F04 ; relancée à la demande, pas en continu |
| Annuler / refaire | **Indispensable démo** | Piège connu : à brancher sur l'historique du document partagé (Yjs `UndoManager`), pas sur l'état local |
| Export PNG/SVG avec titre, légende, version | **Indispensable démo** | Voir §3.3 |
| Légende générée automatiquement | **Indispensable démo** | Dérivée des types présents |
| Grille et accrochage (snapping) | Important | Natif, quasi gratuit |
| Alignement / distribution de la sélection, lignes-guides | Important | Quelques heures |
| Connecteurs orthogonaux avec routage évitant les nœuds | Important | Edge « smoothstep » en MVP ; routage elkjs ensuite |
| Raccourcis (Suppr, Ctrl+Z/Y/C/V/D, Ctrl+A) | Important | |
| Cohérence entre vues (même élément, plusieurs vues ; lien « déployé sur ») | Important | Un modèle unique, plusieurs projections ; suppression propage |
| Différences existant/cible (F10) | Important (déjà P0 produit) | Spécifique ASIT |
| Édition multi-sélection, copier-coller entre schémas | Plus tard | |
| Modèles de schémas, bibliothèques d'icônes fournisseur (Cisco, etc.) | Plus tard | Droits d'usage des icônes à vérifier |
| Calques, notes libres, commentaires | Plus tard (F12 souhaitable) | |
| Import/export draw.io ou ArchiMate Exchange | Plus tard | |

## 5. Recommandation MVP (< 1 jour de développement par agents)

Le plus petit ensemble défendable devant un comité :
1. **Deux vues** sur un seul modèle : « Réseau » et « Fonctionnel », sélecteur de vue dans l'éditeur.
2. **Éléments** : 8 types réseau + 6 types fonctionnels (§3), zones site / sous-réseau-VLAN / DMZ / cloud, liens à protocole + sens.
3. **Interactions** : palette, glisser-déposer, panneau de propriétés, zoom + mini-carte, grille avec accrochage, annuler/refaire, suppression, disposition automatique elkjs.
4. **Pivot** : un lien « héberge » entre un serveur (vue réseau) et une application (vue fonctionnelle), affiché dans les propriétés des deux.
5. **Sortie** : export PNG/SVG avec bandeau titre / version / date / auteur et légende générée.
6. **Qualité de lecture** : état jamais porté par la couleur seule ; types en icône + libellé.

Découpage réaliste dans la stack (React 19 + React Flow + elkjs, `docs/architecture/STACK_ET_ARCHITECTURE.md`) : vocabulaire (`domain` + contrat Zod) ; view-model de palette et propriétés (`presenters`) ; rendu des nœuds, légende, export (`ui-react`). Les connecteurs orthogonaux avec évitement, l'alignement, les raccourcis étendus et la cohérence fine entre vues restent « Important » après la démo. Le périmètre MVP est une estimation de cadrage, non mesurée.

## 6. Sources d'origine (2026-12-17, extraits et résumés)

Remplacées par les sources de l'[audit des normes](AUDIT_NORMES.md) pour tout ce qui concerne les normes.

- ANSSI, *Cartographie du système d'information — guide d'élaboration en cinq étapes* (2018), vues et objets pivots, via la version anglaise `https://cyber.gouv.fr/sites/default/files/2019/04/mapping_the_information_system-anssi-pa-046.pdf` et les résumés `https://cyberveille.esante.gouv.fr/sites/default/files/media/document/2023-12/ANS%20-%20Kit%20de%20Cartographie%20d%27un%20SI.pdf`, `https://linuxfr.org/news/mercator-cartographie-de-si-open-source` (PDF non ouvert).
- ArchiMate 3.1/3.2, couche Technologie : `https://pubs.opengroup.org/architecture/archimate31-doc/chap10.html` ; viewpoints : `https://pubs.opengroup.org/architecture/archimate3-doc/ch-Example-Viewpoints.html` ; changements 3.2 : `https://digital-portfolio.opengroup.org/archimate-specs/latest/99-appendices/05-changes-v3.html`.
- C4 : notation (titre, légende) `https://c4model.com/diagrams/notation` ; conteneurs `https://c4model.com/diagrams/container` ; draw.io C4 `https://www.drawio.com/docs/diagram-types/c4-modelling/`.
- Réseau logique vs physique, VLAN, DMZ, légende : `https://josephstreeter.github.io/docs/infrastructure/networking/diagram-standards.html`, `https://www.techtarget.com/it-infrastructure/tip/Draw-up-a-data-center-network-diagram-youll-actually-use`, `https://creately.com/guides/network-diagram-symbols/` (guides de pratique, pas des normes formelles : il n'existe pas de standard universel).
- React Flow + elkjs : `https://reactflow.dev/learn/layouting/layouting`, `https://reactflow.dev/examples/layout/elkjs` (exemple ELK ; grille, mini-carte, annuler/refaire non vérifiés ici, à confirmer au ticket éditeur).
- Interne : `docs/analyse/01_ANALYSE_ASIT_DOCS.md` §3 (F04-F06, F10) ; `O2-02_Maquettes/DESIGN.md` (règle « jamais la couleur seule »).
- UML déploiement, TOGAF, Lucidchart, Visio, Cloudcraft/Hava : **non consultés** dans cette recherche ; mentionnés pour mémoire uniquement.
