#!/usr/bin/env python3
"""Hygiène d'une PR : « chaque ticket livre ses tests » (CLAUDE.md, docs/technique/architecture §6.3).

Échoue si :
  1. le corps de la PR ne contient pas `Closes #<n>` (ou un autre mot-clé GitHub de fermeture) ;
  2. des fichiers source (hors tests) sont modifiés sans qu'aucun fichier de test soit ajouté ou modifié.
Exception à (2) : le label `no-tests-needed` ET une ligne `Justification : <texte>` dans le corps de la PR.

Entrées (variables d'environnement, pour éviter toute injection par le contenu de la PR) :
  PR_BODY    corps de la PR
  PR_LABELS  noms des labels séparés par des virgules
et en argument le fichier listant les chemins modifiés (un par ligne).
Code de sortie : 0 = conforme, 1 = non conforme, 2 = usage.
"""
import os
import re
import sys

EXEMPT_LABEL = "no-tests-needed"
SOURCE_ROOTS = ("apps/", "packages/", "scripts/")
SOURCE_EXTENSIONS = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".sql", ".css", ".html")

CLOSES = re.compile(r"\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s*:?\s+#(\d+)", re.IGNORECASE)
JUSTIFICATION = re.compile(r"^\s*justification\s*:\s*(\S.{14,})$", re.IGNORECASE | re.MULTILINE)
HTML_COMMENT = re.compile(r"<!--.*?-->", re.DOTALL)
TEST_FILE = re.compile(
    r"(^|/)(test_[^/]*\.py|[^/]*_test\.py)$"
    r"|\.(test|spec|bench)\.(ts|tsx|js|jsx|mjs|cjs)$"
    r"|(^|/)(__tests__|e2e|test)/"
)
CONFIG_FILE = re.compile(r"(^|/)[^/]*\.config\.[cm]?[jt]s$|\.d\.ts$")


def is_test_file(path):
    return bool(TEST_FILE.search(path))


def is_source_file(path):
    """Fichier de code applicatif ou de script, hors tests et hors fichiers de configuration."""
    if not path.startswith(SOURCE_ROOTS) or not path.endswith(SOURCE_EXTENSIONS):
        return False
    return not is_test_file(path) and not CONFIG_FILE.search(path)


def check(body, labels, files):
    """Retourne la liste des erreurs (vide si la PR est conforme)."""
    errors = []
    visible_body = HTML_COMMENT.sub("", body or "")
    if not CLOSES.search(visible_body):
        errors.append(
            "le corps de la PR doit contenir `Closes #<n°>` (numéro du ticket, hors commentaire du modèle)."
        )

    sources = [f for f in files if is_source_file(f)]
    tests = [f for f in files if is_test_file(f)]
    if sources and not tests:
        if EXEMPT_LABEL in labels:
            if not JUSTIFICATION.search(visible_body):
                errors.append(
                    f"le label `{EXEMPT_LABEL}` exige une ligne « Justification : <au moins 15 caractères> » dans le corps de la PR."
                )
        else:
            shown = ", ".join(sources[:5]) + (" …" if len(sources) > 5 else "")
            errors.append(
                f"{len(sources)} fichier(s) source modifié(s) sans aucun fichier de test ajouté ou modifié ({shown}). "
                f"Ajoutez des tests, ou posez le label `{EXEMPT_LABEL}` avec une ligne « Justification : … » dans la PR."
            )
    return errors


def main(argv):
    if len(argv) != 2:
        print("usage: check_ticket_hygiene.py <fichier-des-chemins-modifiés>", file=sys.stderr)
        return 2
    with open(argv[1], encoding="utf-8") as f:
        files = [line.strip().replace("\\", "/") for line in f if line.strip()]
    labels = {x.strip() for x in os.environ.get("PR_LABELS", "").split(",") if x.strip()}
    errors = check(os.environ.get("PR_BODY", ""), labels, files)
    for error in errors:
        print(f"::error title=ticket-hygiene::{error}")
        print(f"ERREUR {error}")
    if errors:
        return 1
    print(f"OK ticket-hygiene : {len(files)} fichier(s) modifié(s), ticket référencé, tests présents ou exemption justifiée.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
