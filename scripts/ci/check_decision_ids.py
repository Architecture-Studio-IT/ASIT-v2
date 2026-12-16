#!/usr/bin/env python3
"""Vérifie le journal des décisions (docs/decisions/JOURNAL.md).

Règles : format des titres, unicité, ordre strictement croissant,
renvois « Remplacée par DEC-XXXX » valides. Code de sortie 1 si erreur.
"""
import re
import sys

TITLE_OK = re.compile(r"^## DEC-(\d{4}) — .+$")
REPLACED = re.compile(r"^- Statut : Remplacée par (.+?)\s*$")
REF = re.compile(r"DEC-(\d{4})")


def check(lines):
    """Retourne la liste des erreurs « ligne N : message »."""
    errors = []
    seen = {}
    last = None
    refs = []
    in_fence = False
    for n, raw in enumerate(lines, 1):
        line = raw.rstrip("\r\n")
        if line.startswith("```"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        if line.startswith("## DEC-"):
            m = TITLE_OK.match(line)
            if not m:
                errors.append(f"ligne {n} : titre invalide (attendu '## DEC-NNNN — titre') : {line!r}")
                continue
            num = int(m.group(1))
            if num in seen:
                errors.append(f"ligne {n} : identifiant DEC-{num:04d} déjà utilisé à la ligne {seen[num]}")
            else:
                seen[num] = n
                if last is not None and num <= last:
                    errors.append(f"ligne {n} : DEC-{num:04d} n'est pas strictement supérieur à DEC-{last:04d}")
                last = num if last is None else max(last, num)
            continue
        m = REPLACED.match(line)
        if m:
            for r in REF.finditer(m.group(1)):
                refs.append((n, int(r.group(1))))
            if not REF.search(m.group(1)):
                errors.append(f"ligne {n} : renvoi « Remplacée par » sans identifiant DEC-XXXX")
    for n, ref in refs:
        if ref not in seen:
            errors.append(f"ligne {n} : renvoi vers DEC-{ref:04d} inexistant")
    return errors


def main(argv):
    if len(argv) != 2:
        print("usage: check_decision_ids.py <JOURNAL.md>", file=sys.stderr)
        return 2
    with open(argv[1], encoding="utf-8") as f:
        errors = check(f.readlines())
    for e in errors:
        print(f"ERREUR {argv[1]} {e}")
    if errors:
        return 1
    print(f"OK {argv[1]} : journal des décisions valide")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
