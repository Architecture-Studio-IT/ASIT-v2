#!/usr/bin/env python3
"""Contrôle de la documentation (docs/), ticket DOC-01.

Règles :
  1. chaque lien relatif d'un fichier Markdown (`[texte](cible)`) pointe vers un fichier existant ;
  2. une ancre `#…` pointant vers un autre fichier Markdown existe dans la cible
     (comparaison GitHub : minuscules, espaces et signes de ponctuation retirés, espaces en tirets) ;
  3. chaque dossier de `docs/features/` contient un `README.md`.

Usage :
    python3 scripts/ci/check_docs.py <dossier-docs>   # ex. : python3 scripts/ci/check_docs.py docs

Code de sortie : 0 = conforme, 1 = erreurs (une par ligne, avec fichier et lien), 2 = usage.
"""
import re
import sys
import unicodedata
from pathlib import Path

# Cibles Markdown : fichier, fichier#ancre ou dossier (se termine par /).
LINK = re.compile(r"\[[^\]]*\]\(([^)\s]+)\)")
# Cible absolue ou protocolaire (http:, mailto:, /…), hors périmètre du contrôle.
EXTERNAL = re.compile(r"^[a-z][a-z0-9+.-]*:|^//|^/")


def slugify(heading):
    """Ancre GitHub d'un titre : minuscules, espaces et ponctuation retirées, espaces en tirets."""
    text = heading.strip().lower()
    kept = []
    for ch in text:
        category = unicodedata.category(ch)
        # GitHub retire ponctuation et symboles (catégories P* et S*) mais garde lettres,
        # chiffres, tirets et soulignés ; les espaces deviennent des tirets.
        if category[0] in "LN" or ch in " -_":
            kept.append(ch)
    return "".join(kept).replace(" ", "-")


def file_anchors(path):
    """Ensemble des ancres présentes dans un fichier Markdown (titres de niveau 1 à 6)."""
    anchors = set()
    in_fence = False
    with open(path, encoding="utf-8") as f:
        for raw in f:
            line = raw.rstrip("\r\n")
            if line.startswith("```"):
                in_fence = not in_fence
                continue
            if in_fence:
                continue
            m = re.match(r"^#{1,6}\s+(.+?)\s*#*\s*$", line)
            if m:
                anchors.add(slugify(m.group(1)))
    return anchors


def markdown_files(root):
    return sorted(p for p in root.rglob("*.md") if p.is_file())


def check_links(root):
    """Retourne la liste des erreurs « fichier : lien invalide » (chemins relatifs du dossier root)."""
    errors = []
    for md in markdown_files(root):
        with open(md, encoding="utf-8") as f:
            for n, raw in enumerate(f, 1):
                for target in LINK.findall(raw):
                    target = target.split("#", 1)[0].strip()
                    if not target or EXTERNAL.match(target):
                        continue
                    resolved = (md.parent / target).resolve()
                    if not resolved.exists():
                        errors.append(f"{md.relative_to(root)} : ligne {n} : lien relatif cassé vers « {target} »")
    return errors


def check_anchors(root):
    """Retourne la liste des erreurs « fichier : ancre absente » pour les cibles Markdown."""
    errors = []
    anchors_cache = {}
    for md in markdown_files(root):
        with open(md, encoding="utf-8") as f:
            for n, raw in enumerate(f, 1):
                for link in LINK.findall(raw):
                    if "#" not in link:
                        continue
                    file_part, anchor = link.split("#", 1)
                    file_part = file_part.strip()
                    if not file_part or EXTERNAL.match(file_part):
                        continue
                    target = (md.parent / file_part).resolve()
                    if not target.is_file() or target.suffix.lower() != ".md":
                        continue
                    if target not in anchors_cache:
                        anchors_cache[target] = file_anchors(target)
                    if anchor not in anchors_cache[target]:
                        errors.append(
                            f"{md.relative_to(root)} : ligne {n} : ancre « #{anchor} » absente de {file_part}"
                        )
    return errors


def check_features_readme(root):
    """Retourne la liste des erreurs « dossier sans README.md » sous docs/features/."""
    errors = []
    features = root / "features"
    if not features.is_dir():
        return errors
    for child in sorted(features.iterdir()):
        if child.is_dir():
            if not (child / "README.md").is_file():
                errors.append(f"docs/features/{child.name} : dossier sans README.md")
    return errors


def check(root):
    """Contrôle complet d'un dossier de documentation ; retourne la liste des erreurs."""
    root = Path(root)
    errors = []
    errors.extend(check_links(root))
    errors.extend(check_anchors(root))
    errors.extend(check_features_readme(root))
    return errors


def main(argv):
    if len(argv) != 2:
        print("usage: check_docs.py <dossier-docs>", file=sys.stderr)
        return 2
    root = Path(argv[1])
    if not root.is_dir():
        print(f"ERREUR {root} : dossier introuvable", file=sys.stderr)
        return 2
    errors = check(root)
    for error in errors:
        print(f"ERREUR {root} {error}")
    if errors:
        return 1
    print(f"OK {root} : documentation valide (liens relatifs, ancres, README des fonctionnalités)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))