# <Nom de la fonctionnalité>

> Modèle de fiche de fonctionnalité (ticket DOC-01). Copiez ce dossier en `docs/features/<slug>/`
> (slug anglais en `kebab-case`), remplacez chaque rubrique et supprimez les lignes d'aide.
> Le lien de cette page dans [`docs/README.md`](../../README.md) est à jour.

## Résumé

En une ou deux phrases : ce que fait la fonctionnalité, pour qui, et où elle est visible (web, desktop, API).

## Comportement attendu

Ce que l'utilisateur observe, vérifié dans l'application (pas l'intention du ticket) :

- Cas nominal : …
- Cas d'erreur et cas limites : …
- États (enregistrement, chargement, vide) : …

## Parcours utilisateur

1. …
2. …

## Différences web / desktop

Rappeler la règle de parité (DEC-0061) : toute fonctionnalité existe sur les deux versions. Lister ici les seules
différences admises pour cette fonctionnalité, ou écrire « Aucune ».

| Aspect | Web | Desktop |
|---|---|---|
| Stockage | … | … |
| Téléchargement | … | … |

## Fichiers principaux du code

| Rôle | Chemin |
|---|---|
| Domaine | `packages/domain/src/...` |
| Cas d'usage | `packages/application/src/...` |
| View-model | `packages/presenters/src/...` |
| Écrans | `packages/ui-react/src/...` |
| Adaptateurs | `packages/...` |
| Composition | `apps/web/src/...`, `apps/desktop/src/...` |

## Tests qui la couvrent

| Niveau | Fichiers |
|---|---|
| Unitaires | `packages/....test.ts` |
| Intégration | `packages/....int.test.ts` |
| E2E web | `e2e/web/....spec.ts` |
| E2E desktop | `e2e/desktop/....spec.ts` |

## Tickets

- `MVP-NNN` — <titre> (issue #<n°>)

## Décisions liées

- [DEC-NNNN — titre](../../decisions/JOURNAL.md) — <ce que la décision change pour cette fonctionnalité>