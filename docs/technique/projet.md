# Format du projet ASIT

Le format du projet est défini dans `packages/domain/src/schema/` (aucune dépendance, DEC-0047) :

## Modèle

```ts
Project {
  schemaVersion;                 // 1 (CURRENT_SCHEMA_VERSION)
  id;
  meta: { name; title; version; date; author };   // date = chaîne AAAA-MM-JJ fournie par l'appelant
  network: Diagram;             // vue réseau (infrastructure logique)
  functional: Diagram;          // vue fonctionnelle (applicatif)
  hosting: { applicationId; serverId }[];   // lien « héberge » entre un serveur et une application
}
```

- `Diagram { view: 'network' | 'functional'; nodes; links; zones }` (`packages/domain/src/schema/diagram.ts`).
- `DiagramNode { id; type; label; position: {x, y}; ip?; model?; technology?; notes? }` :
  `position` est le **centre absolu** du nœud (DEC-0050) ; les bords sont inclus.
- `DiagramLink { id; from; to; protocol?; port?; bandwidth?; direction; style }` :
  sens `none` / `forward` / `both`, style `solid` / `dashed` / `thick`.
- `Zone { id; kind; label; rect: {x, y, width, height}; parentId?; cidr?; vlanId? }` :
  zones réseau `site`, `subnet`, `dmz`, `cloud` ; zone fonctionnelle `domain`. Le rattachement d'un nœud à une zone
  se calcule par la géométrie (pas de `zoneId` stocké).

## Vocabulaire (DEC-0038)

Types réseau (8) : `server`, `switch`, `router`, `firewall`, `storage`, `endpoint`, `internet`, `cloud-gateway`.
Types fonctionnels (5) : `application`, `middleware`, `database`, `cloud-service`, `external-actor`.
Détail et justifications : [`../produit/produit-normes.md`](../produit/produit-normes.md) §3.

## Validation et sérialisation

- `validateProject(p): Result<Project, ProjectError[]>` (`validate-project.ts`) : codes `DUPLICATE_ID`,
  `LINK_DANGLING_ENDPOINT`, `NODE_TYPE_NOT_IN_VIEW`, `ZONE_KIND_NOT_IN_VIEW`, `ZONE_PARENT_UNKNOWN`, `ZONE_CYCLE`,
  `HOSTING_INVALID`.
- `serializeProject(p): string` et `parseProject(text): Result<Project, ...>` (`project-json.ts`) : validation
  manuelle, aucune bibliothèque. Un `schemaVersion` supérieure à la version courante donne
  `SCHEMA_VERSION_UNSUPPORTED` (jamais d'exception) ; un texte non JSON donne `INVALID_JSON`.

## Stockage

Le stockage passe par le port `ProjectRepository` (DEC-0044) : `localStorage` sur le web, profil Electron sur le
desktop (`packages/client-infra/src/key-value-project.repository.ts`). Une entrée illisible reste listée « Illisible »
(non ouvrable, supprimable) au chargement (DEC-0052).

## Voir aussi

- Fiches de [`features/`](../features/).
- [`architecture/STACK_ET_ARCHITECTURE.md`](architecture/STACK_ET_ARCHITECTURE.md) : couches et paquets.