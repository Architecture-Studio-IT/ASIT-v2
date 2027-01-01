# Audit des normes de schémas réseau et fonctionnels

Ticket : #68. Décision : [DEC-0067](../decisions/JOURNAL.md). Sources ouvertes le 2027-01-01. S'applique de la même façon au
web et au desktop.

**Statut : à relire par un second membre de l'équipe** (voir [Relecture](#relecture)).

## En bref

- Aucun des textes ouverts n'impose une notation complète pour un schéma réseau ou fonctionnel. Les choix graphiques d'ASIT
  sont libres, à condition d'être expliqués par une légende.
- **Forme des liens** : libre. UML l'écrit explicitement.
- **Nombre de points de connexion par élément** : aucune limite trouvée.
- **Couleurs des zones** : libres, mais jamais seules à porter une information, et expliquées dans la légende.
- **Titre, date, version et légende** : demandés par l'ANSSI sur chaque schéma. ASIT les a dans ses exports.
- **Matériel** : le modèle et les caractéristiques techniques ont leur place dans la vue réseau logique. L'emplacement (salle,
  baie) relève de la vue physique. Dans la vue fonctionnelle, l'ANSSI ne cite que les serveurs qui portent une application.
- ArchiMate et plusieurs normes ISO / IEC n'ont pas pu être ouverts : ASIT ne les cite plus comme références.

## Sources

Un verdict ne s'appuie que sur un texte réellement ouvert.

### Ouvertes

| Clé | Document | Nature | Ce qui a été lu |
|---|---|---|---|
| **ANSSI-46** | ANSSI, [*Mapping the information system*](https://messervices.cyber.gouv.fr/documents-guides/mapping_the_information_system-anssi-pa-046.pdf), PA-046, 2018, version anglaise officielle | recommandation | p. 16-17, 22-23, 28, annexe 1 (p. 36-42), glossaire (p. 52-54) |
| **ANSSI-75** | ANSSI, [*Recommandations pour les architectures des SI sensibles ou Diffusion Restreinte*](https://messervices.cyber.gouv.fr/documents-guides/anssi-guide-recommandations_architectures_systemes_information_sensibles_ou_diffusion_restreinte-v1.2.pdf), PG-075, v1.2, 24/09/2021 | recommandation | § 3.1.1 (p. 18-19), R38 (§ 5.4) |
| **UML** | OMG, [*UML Superstructure* 2.4.1](https://www.omg.org/spec/UML/2.4.1/Superstructure/PDF), formal/2011-08-06 | norme | § 2.3, 7.3.3, 10.3.2, 10.3.7, 10.3.11, 10.4, 17.2.1, annexe A |
| **C4** | S. Brown, pages officielles [notation](https://c4model.com/diagrams/notation), [conteneurs](https://c4model.com/diagrams/container), [déploiement](https://c4model.com/diagrams/deployment), [liste de contrôle](https://c4model.com/diagrams/checklist) | recommandation | les quatre pages |
| **WCAG** | W3C, [*WCAG 2.2*](https://www.w3.org/TR/WCAG22/), recommandation du 12/12/2024 | norme | critères 1.4.1, 1.4.3, 1.4.11 |
| **ISO 42010** | ISO/IEC/IEEE 42010:2022, [extrait public](https://cdn.standards.iteh.ai/samples/74393/fc7b7f103d8446a4b87a3261e31370d3/ISO-IEC-IEEE-42010-2022.pdf) | norme | sommaire, § 1, § 3, § 4 et début du § 5 seulement |

UML 2.4.1 n'est pas la dernière version : la 2.5.1 (décembre 2017) était trop lourde pour l'outil de lecture utilisé. La
relecture doit confirmer que les passages cités y sont toujours.

### Non ouvertes

| Document | Raison | Conséquence |
|---|---|---|
| ArchiMate 3.2, 3.1, 3.0 et 2.1 (The Open Group) | pages en ligne réservées aux comptes connectés | tout verdict ArchiMate est **non vérifié** |
| ISO/IEC/IEEE 42010:2022, § 5.2.8 et § 6 | texte payant | exigences sur les légendes et l'identification **non vérifiées** |
| IEC 60617 et ISO 14617 (symboles graphiques) | accès refusé | **non vérifié** ; aucun symbole d'ASIT n'est présenté comme normalisé |
| IEC 61082-1:2014 (documents d'électrotechnique) | texte payant, seul le [résumé du catalogue](https://webstore.iec.ch/en/publication/4469) est public | **non vérifié** ; le résumé parle de schémas électrotechniques |
| ISO 5807 (organigrammes) | accès refusé | **non vérifié** |

## Verdicts

- **Imposé** : exigé par une norme, pour qui s'en réclame. ASIT ne se réclame d'aucune.
- **Recommandé** : demandé par un guide ou une recommandation reconnue.
- **Libre** : un texte laisse le choix, ou aucun texte ouvert n'en parle (précisé).
- **Déconseillé** : contraire à une recommandation.

### Liens

| Question | Vue réseau | Vue fonctionnelle | Source |
|---|---|---|---|
| Forme : angles droits, courbe ou droite | **Libre** | **Libre** | UML § 7.3.3, « Style Guidelines » (p. 41) : les trois sont admises, au choix de l'utilisateur. C4 et ANSSI-46 n'en parlent pas. |
| Croisements | **Libre**, petit pont facultatif | **Libre**, petit pont facultatif | UML § 7.3.3, « Presentation Options » (p. 41) |
| Nombre et position des points de connexion | **Libre** | **Libre** | Aucune limite trouvée dans les sections lues. UML § 10.3.11 (p. 217) relie les nœuds entre eux sans fixer de nombre. |
| Sens | **Libre** : un lien entre deux équipements peut être sans flèche | **Recommandé** : une flèche, un seul sens par trait | Réseau : UML § 10.3.2 et 10.3.11. Fonctionnelle : C4, notation ; ANSSI-46 p. 37, un flux a un émetteur et un récepteur. |
| Deux flèches sur un même trait | **Libre** | **Déconseillé** | C4, notation : chaque trait représente une relation à sens unique |
| Style du trait | **Libre**, à expliquer dans la légende | **Libre**, à expliquer dans la légende | C4, notation et liste de contrôle. Dans la notation UML, un flux d'information est une flèche tiretée « flow » (§ 17.2.1 et 7.3.12) : le tireté n'a donc pas de sens universel. |
| Étiquette | Protocole : **libre** | But du lien et protocole : **recommandé** | C4, notation : étiqueter chaque trait, avec la technologie entre conteneurs |

### Couleurs

| Question | Les deux vues | Source |
|---|---|---|
| Couleur d'un type de zone ou d'élément | **Libre** : aucune couleur normalisée trouvée | C4, notation : aucune couleur imposée. ANSSI-46 p. 17 : chaque organisation définit sa représentation. |
| Même couleur, même sens dans tout le schéma | **Recommandé** | C4, notation ; ANSSI-46 p. 17 |
| Information portée par la couleur seule | **Déconseillé** | WCAG 1.4.1 (niveau A) ; C4, notation (impression en noir et blanc, daltonisme) |
| Couleurs expliquées dans la légende | **Recommandé** | C4, notation |
| Contraste du texte | **Recommandé** : 4,5:1, ou 3:1 pour un grand texte | WCAG 1.4.3 (niveau AA) |
| Contraste des traits et symboles utiles | **Recommandé** : 3:1 | WCAG 1.4.11 (niveau AA) |

Les WCAG sont une norme pour les contenus web ; ASIT les prend comme recommandation pour ses schémas.

L'ANSSI utilise des couleurs dans ses propres guides, par exemple bleu pour un SI sensible et vert pour un SI usuel (ANSSI-75
§ 3.1.1). Ce sont les conventions de ce guide, pas une règle générale. Sa recommandation R38 porte sur la couleur des
**câbles**, pas des schémas.

### Informations du schéma

| Information | Les deux vues | Source |
|---|---|---|
| Titre | **Recommandé** | ANSSI-46 p. 23 ; C4, notation |
| Type et périmètre du schéma | **Recommandé** | C4, notation |
| Date et version | **Recommandé** | ANSSI-46 p. 23. C4 n'en parle pas. |
| Légende | **Recommandé** | ANSSI-46 p. 23 (« caption ») ; C4, notation, même avec une notation connue |
| Mention de protection (confidentialité) | **Recommandé** si le contenu le justifie | ANSSI-46 p. 22 |
| Auteur | **Libre** : choix d'ASIT | aucune source ouverte ne le demande |

UML prévoit un cadre et un titre, mais les rend facultatifs (annexe A, p. 691).

### Éléments et matériel

| Question | Vue réseau | Vue fonctionnelle | Source |
|---|---|---|---|
| Découpage entre logique et physique | **Recommandé** : deux vues distinctes | sans objet | ANSSI-46 p. 39-42 |
| Modèle et caractéristiques d'un équipement | **Recommandé** parmi les attributs (commutateur, routeur, sécurité, serveur logique) | Aucune source ne les demande : **libre**, hors sujet | ANSSI-46 p. 40 ; p. 36-37 pour la vue applicative |
| Adresse IP, réseau, DMZ | **Recommandé** | sans objet | ANSSI-46 p. 39-40 |
| Emplacement : site, bâtiment, salle, baie | Attribut de la vue physique ; **libre** ici | sans objet | ANSSI-46 p. 41-42 |
| Machine dans la vue fonctionnelle | sans objet | Par les serveurs qui portent l'application : **recommandé** | ANSSI-46 p. 37 ; C4, déploiement, réserve les machines à un autre schéma |
| Quantité d'informations sur une carte | **Libre** : tout l'inventaire n'a pas à être affiché | idem | ANSSI-46 p. 23 |
| Symbole d'un équipement | **Libre**, à expliquer dans la légende | idem | C4, déploiement. UML § 10.3.7 et 10.3.11 dessine un cube, pour qui suit UML. |
| Type écrit sur chaque élément | **Recommandé** | **Recommandé** | C4, notation |

## Réponses aux tickets du designer

| Ticket | Vue réseau | Vue fonctionnelle |
|---|---|---|
| **#70** (DES-03) : la couleur d'une zone a-t-elle un sens normalisé ? | Non. Rien à signaler dans le sélecteur. Contraste et pourtour à garantir, couleurs personnalisées à expliquer dans la légende. | Identique. |
| **#72** (DES-05) : une forme de lien est-elle interdite ou déconseillée ? | Non. Aucun avertissement nécessaire. | Identique. |
| **#74** (DES-07) : le nombre de points de connexion est-il limité ? | Non. La limite actuelle (DEC-0059) est un choix d'ASIT et peut être levée. | Identique. |
| **#81** (MKT-04) : une machine a-t-elle sa place dans la vue ? | Oui, avec son modèle et ses caractéristiques. L'emplacement physique est à garder en option. | Pas directement : par le lien « héberge ». Les caractéristiques matérielles n'y sont pas demandées. |

## Écarts entre ASIT et les recommandations

| # | Écart | Source | Suite |
|---|---|---|---|
| 1 | La légende citait ArchiMate, jamais vérifié | critère du ticket #68 | **corrigé ici** |
| 2 | Aucune mention de protection sur le schéma | ANSSI-46 p. 22 | ticket à créer ; lien avec #102 |
| 3 | L'étiquette d'un lien ne dit pas à quoi il sert, seulement le protocole et le port | C4, notation | ticket à créer |
| 4 | « Tireté : secours ou asynchrone » : deux sens pour un même trait dans la légende. Le panneau « Propriétés » dit « Pointillé » | C4, liste de contrôle | ticket à créer |
| 5 | « Deux flèches » est proposé dans la vue fonctionnelle sans avertissement | C4, notation | à trancher dans #77 |
| 6 | La légende ne sait pas expliquer une couleur choisie par l'utilisateur | C4, notation | #70 |
| 7 | Le modèle d'un équipement n'est pas affiché sur sa carte | ANSSI-46 p. 40 | #81, #83 |
| 8 | L'adresse IP n'a qu'un champ libre ; filtrage, chiffrement et système ne sont pas décrits | ANSSI-46 p. 37, 39-40 | #78 pour le matériel ; le reste à trancher dans #77 |
| 9 | La vue réseau mêle des objets logiques (sous-réseau, DMZ) et des objets que l'ANSSI place dans la vue physique (site, poste, stockage) | ANSSI-46 p. 39-42 | gardé : aide à lire un petit SI, et l'ANSSI ne l'interdit pas |

Déjà conformes aux recommandations : titre, vue, version, date et légende dans l'export ; type écrit sur chaque carte ; types
reconnaissables sans la couleur ; lien « héberge » ; pourtour des zones à 4:1 sur leur fond.

## Conformité

ASIT **n'est conforme à aucune de ces normes et ne le revendique pas**. UML n'admet une déclaration de conformité que pour un
niveau entièrement pris en charge (§ 2.3) ; ISO 42010 porte sur une description d'architecture complète, pas sur un outil de
dessin (§ 1 et 4). La légende dit seulement de quoi la notation s'inspire.

## Relecture

À faire par un membre de l'équipe autre que l'auteur, avant de fermer #68 : ouvrir au moins cinq références et confirmer le
verdict. Les plus utiles :

- [ ] UML, « Style Guidelines » (p. 41) : forme des liens, à confirmer aussi dans UML 2.5.1.
- [ ] ANSSI-46 p. 23 : titre, date, version, légende.
- [ ] ANSSI-46 p. 40 : modèle et caractéristiques dans la vue logique.
- [ ] ANSSI-46 p. 22 : mention de protection.
- [ ] C4, notation : couleurs, sens et étiquette des liens.
- [ ] WCAG 1.4.1 : couleur seule.
- [ ] ArchiMate 3.2, avec un compte The Open Group si quelqu’un en a un : couleurs et forme des liens.
