# Modèle d'une décision (ticket DOC-01)

> Les décisions vivent dans [`JOURNAL.md`](JOURNAL.md) : une entrée à la fin du fichier, au format exact décrit
> en tête (rubriques : titre, résumé, ticket associé, contexte, décision, conséquences). Le ticket `DOC-02`
> les sépare en un fichier par décision et détaille ici les métadonnées de chaque rubrique.
>
> Règles (DEC-0002) : identifiant `DEC-NNNN` (4 chiffres), plus grand existant + 1, jamais réutilisé ;
> une décision remplacée est marquée « Remplacée par DEC-XXXX », jamais supprimée ;
> contrôle : `python3 scripts/ci/check_decision_ids.py docs/decisions/JOURNAL.md`.
>
> Les liens vers d'autres décisions ou vers des fonctionnalités sont relatifs
> (par exemple [`docs/README.md`](../README.md), `DEC-0049`).