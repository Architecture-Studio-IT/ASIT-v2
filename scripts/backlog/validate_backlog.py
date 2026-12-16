#!/usr/bin/env python3
"""Validate the beta backlog plan (docs/backlog/BACKLOG_BETA.yaml).

Checks (DEC-0035): unique and well-formed keys (US-NNN, EPNN, MN, FNN), valid references (epic, milestone,
features, dependencies), no dependency cycle, sizes limited to XS/S/M, coherent milestones and priorities along
dependencies, epic/story feature consistency and coverage of every "indispensable" F-id.

Usage:
    python3 scripts/backlog/validate_backlog.py docs/backlog/BACKLOG_BETA.yaml [--summary]

Exit code 0 when the file is valid, 1 otherwise (errors printed in French, one per line).
`--summary` prints a Markdown report (counts, critical path, F-id coverage) after a successful validation.
"""

import argparse
import datetime
import re
import sys
from pathlib import Path

import yaml

STORY_KEY = re.compile(r"^US-\d{3}$")
EPIC_KEY = re.compile(r"^EP\d{2}$")
MILESTONE_KEY = re.compile(r"^M\d+$")
FEATURE_ID = re.compile(r"^F\d{2}$")
DEC_ID = re.compile(r"^DEC-\d{4}$")

PRIORITIES = ("P0", "P1", "P2")
SIZE_POINTS = {"XS": 1, "S": 2, "M": 3}
STORY_TYPES = ("story", "task")
FEATURE_PRIORITIES = ("indispensable", "souhaitable", "apres")
AREAS = ("docs", "ci", "infra", "backend", "frontend", "desktop", "data", "catalog", "design")
TITLE_MAX = 80
REPO_ROOT = Path(__file__).resolve().parents[2]


class UniqueKeyLoader(yaml.SafeLoader):
    """SafeLoader that rejects duplicated keys inside a mapping (PyYAML silently keeps the last one)."""


def _construct_mapping(loader, node, deep=False):
    seen = set()
    for key_node, _ in node.value:
        key = loader.construct_object(key_node, deep=deep)
        if key in seen:
            raise yaml.constructor.ConstructorError(
                None, None, f"clé YAML dupliquée « {key} »", key_node.start_mark
            )
        seen.add(key)
    return loader.construct_mapping(node, deep)


UniqueKeyLoader.add_constructor(yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, _construct_mapping)


def load_text(text):
    return yaml.load(text, Loader=UniqueKeyLoader)


def _as_date(value):
    if isinstance(value, datetime.datetime):
        return value.date()
    if isinstance(value, datetime.date):
        return value
    if isinstance(value, str):
        try:
            return datetime.date.fromisoformat(value)
        except ValueError:
            return None
    return None


def _str_list(value):
    return isinstance(value, list) and all(isinstance(v, str) for v in value)


def _non_empty_str(value):
    return isinstance(value, str) and value.strip() != ""


def _items(data, section, errors):
    items = data.get(section)
    if not isinstance(items, list):
        errors.append(f"section « {section} » absente ou n'est pas une liste")
        return []
    good = []
    for index, item in enumerate(items):
        if isinstance(item, dict):
            good.append(item)
        else:
            errors.append(f"{section}[{index}] : un objet est attendu")
    return good


def _check_milestones(data, errors):
    milestones = {}
    previous_due = None
    for m in _items(data, "milestones", errors):
        key = m.get("key")
        where = f"jalon {key!r}"
        if not isinstance(key, str) or not MILESTONE_KEY.match(key):
            errors.append(f"{where} : clé invalide (format attendu M<n>)")
            continue
        if key in milestones:
            errors.append(f"{where} : clé dupliquée")
            continue
        if not _non_empty_str(m.get("title")):
            errors.append(f"{where} : titre manquant")
        if not isinstance(m.get("description", ""), str):
            errors.append(f"{where} : description doit être un texte")
        due = _as_date(m.get("due"))
        if due is None:
            errors.append(f"{where} : date « due » manquante ou invalide (AAAA-MM-JJ)")
        elif previous_due is not None and due <= previous_due:
            errors.append(f"{where} : les jalons doivent être listés par date strictement croissante")
        if due is not None:
            previous_due = due
        milestones[key] = due
    return milestones


def _check_features(data, errors):
    features = {}
    for f in _items(data, "features", errors):
        fid = f.get("id")
        where = f"fonctionnalité {fid!r}"
        if not isinstance(fid, str) or not FEATURE_ID.match(fid):
            errors.append(f"{where} : id invalide (format attendu F<nn>)")
            continue
        if fid in features:
            errors.append(f"{where} : id dupliqué")
            continue
        if not _non_empty_str(f.get("title")):
            errors.append(f"{where} : titre manquant")
        priority = f.get("priority")
        if priority not in FEATURE_PRIORITIES:
            errors.append(f"{where} : priorité invalide {priority!r} (attendu : {', '.join(FEATURE_PRIORITIES)})")
        deferred = f.get("deferred_by")
        if deferred is not None and (not isinstance(deferred, str) or not DEC_ID.match(deferred)):
            errors.append(f"{where} : deferred_by doit être un identifiant DEC-NNNN")
            deferred = None
        if priority == "apres" and deferred is None:
            errors.append(f"{where} : une fonctionnalité « apres » doit citer la décision de report (deferred_by)")
        features[fid] = {"priority": priority, "deferred_by": deferred}
    return features


def _check_epics(data, milestones, features, errors):
    epics = {}
    for e in _items(data, "epics", errors):
        key = e.get("key")
        where = f"épic {key!r}"
        if not isinstance(key, str) or not EPIC_KEY.match(key):
            errors.append(f"{where} : clé invalide (format attendu EP<nn>)")
            continue
        if key in epics:
            errors.append(f"{where} : clé dupliquée")
            continue
        if not _non_empty_str(e.get("title")):
            errors.append(f"{where} : titre manquant")
        if not _non_empty_str(e.get("goal")):
            errors.append(f"{where} : objectif (goal) manquant")
        feats = e.get("features", [])
        if not _str_list(feats):
            errors.append(f"{where} : features doit être une liste d'ids")
            feats = []
        for fid in feats:
            if fid not in features:
                errors.append(f"{where} : fonctionnalité inconnue {fid}")
        milestone = e.get("milestone")
        if milestone not in milestones:
            errors.append(f"{where} : jalon inconnu {milestone!r}")
        epics[key] = {"features": set(feats), "milestone": milestone}
    return epics


def _check_detail(where, detail, base_dir, errors):
    if isinstance(detail, dict):
        if not detail:
            errors.append(f"{where} : detail ne doit pas être un objet vide")
        return
    if not _non_empty_str(detail):
        errors.append(f"{where} : detail manquant (« todo », un texte, un objet ou un chemin .md)")
        return
    text = detail.strip()
    if text.endswith(".md") and "\n" not in text:
        if not (base_dir / text).is_file():
            errors.append(f"{where} : le fichier de détail « {text} » n'existe pas")


def _check_stories(data, milestones, features, epics, base_dir, errors):
    retired = data.get("retired", [])
    if not _str_list(retired):
        errors.append("section « retired » : liste de clés attendue")
        retired = []
    retired = set(retired)
    stories = {}
    for s in _items(data, "stories", errors):
        key = s.get("key")
        where = f"story {key!r}"
        if not isinstance(key, str) or not STORY_KEY.match(key):
            errors.append(f"{where} : clé invalide (format attendu US-<nnn>)")
            continue
        if key in stories:
            errors.append(f"{where} : clé dupliquée")
            continue
        if key in retired:
            errors.append(f"{where} : clé abandonnée (retired), elle ne doit jamais être réutilisée")
        epic = s.get("epic")
        if epic not in epics:
            errors.append(f"{where} : épic inconnu {epic!r}")
        title = s.get("title")
        if not _non_empty_str(title):
            errors.append(f"{where} : titre manquant")
        elif len(title) > TITLE_MAX:
            errors.append(f"{where} : titre de {len(title)} caractères (maximum {TITLE_MAX})")
        if s.get("type") not in STORY_TYPES:
            errors.append(f"{where} : type invalide {s.get('type')!r} (attendu : story ou task)")
        feats = s.get("features", [])
        if not _str_list(feats):
            errors.append(f"{where} : features doit être une liste d'ids")
            feats = []
        for fid in feats:
            if fid not in features:
                errors.append(f"{where} : fonctionnalité inconnue {fid}")
        deps = s.get("depends_on", [])
        if not _str_list(deps):
            errors.append(f"{where} : depends_on doit être une liste de clés")
            deps = []
        if len(set(deps)) != len(deps):
            errors.append(f"{where} : dépendance listée deux fois")
        if key in deps:
            errors.append(f"{where} : une story ne peut pas dépendre d'elle-même")
        priority = s.get("priority")
        if priority not in PRIORITIES:
            errors.append(f"{where} : priorité invalide {priority!r} (attendu : P0, P1 ou P2)")
        size = s.get("size")
        if size not in SIZE_POINTS:
            hint = " : une story L/XL doit être redécoupée" if size in ("L", "XL") else ""
            errors.append(f"{where} : taille invalide {size!r} (attendu : XS, S ou M){hint}")
        milestone = s.get("milestone")
        if milestone not in milestones:
            errors.append(f"{where} : jalon inconnu {milestone!r}")
        areas = s.get("areas", [])
        if not _str_list(areas) or any(a not in AREAS for a in areas):
            errors.append(f"{where} : areas doit être une liste parmi {', '.join(AREAS)}")
        issue = s.get("issue")
        if issue is not None and (not isinstance(issue, int) or isinstance(issue, bool) or issue <= 0):
            errors.append(f"{where} : issue doit être un numéro d'issue positif")
        if "detail" not in s:
            errors.append(f"{where} : champ detail manquant")
        else:
            _check_detail(where, s.get("detail"), base_dir, errors)
        stories[key] = {
            "epic": epic,
            "title": title if isinstance(title, str) else "",
            "features": set(feats),
            "depends_on": [d for d in deps if d != key],
            "priority": priority,
            "size": size,
            "milestone": milestone,
        }
    return stories


def find_cycle(stories):
    """Return one dependency cycle as a list of keys (first key repeated at the end), or None."""
    WHITE, GREY, BLACK = 0, 1, 2
    color = {k: WHITE for k in stories}
    for start in sorted(stories):
        if color[start] != WHITE:
            continue
        stack = [(start, iter(stories[start]["depends_on"]))]
        path = [start]
        color[start] = GREY
        while stack:
            node, children = stack[-1]
            advanced = False
            for child in children:
                if child not in stories:
                    continue
                if color[child] == GREY:
                    return path[path.index(child):] + [child]
                if color[child] == WHITE:
                    color[child] = GREY
                    path.append(child)
                    stack.append((child, iter(stories[child]["depends_on"])))
                    advanced = True
                    break
            if not advanced:
                color[node] = BLACK
                path.pop()
                stack.pop()
    return None


def _check_cross(stories, epics, milestones, features, errors):
    rank = {p: i for i, p in enumerate(PRIORITIES)}
    for key, s in sorted(stories.items()):
        epic = epics.get(s["epic"])
        due = milestones.get(s["milestone"])
        if epic is not None:
            extra = s["features"] - epic["features"]
            if extra:
                errors.append(
                    f"story {key} : fonctionnalités {', '.join(sorted(extra))} absentes de son épic {s['epic']}"
                )
            epic_due = milestones.get(epic["milestone"])
            if due is not None and epic_due is not None and due > epic_due:
                errors.append(
                    f"story {key} : jalon {s['milestone']} postérieur au jalon de son épic {s['epic']} ({epic['milestone']})"
                )
        for dep in s["depends_on"]:
            other = stories.get(dep)
            if other is None:
                errors.append(f"story {key} : dépendance inconnue {dep}")
                continue
            dep_due = milestones.get(other["milestone"])
            if due is not None and dep_due is not None and dep_due > due:
                errors.append(
                    f"story {key} ({s['milestone']}) dépend de {dep} planifiée plus tard ({other['milestone']})"
                )
            if s["priority"] in rank and other["priority"] in rank and rank[other["priority"]] > rank[s["priority"]]:
                errors.append(
                    f"story {key} ({s['priority']}) dépend de {dep} de priorité plus basse ({other['priority']})"
                )
    for key, epic in sorted(epics.items()):
        own = [s for s in stories.values() if s["epic"] == key]
        if not own:
            errors.append(f"épic {key} : aucune story")
            continue
        covered = set().union(*(s["features"] for s in own))
        missing = epic["features"] - covered
        if missing:
            errors.append(f"épic {key} : fonctionnalités {', '.join(sorted(missing))} couvertes par aucune de ses stories")
    coverage = feature_coverage(stories)
    for fid, f in sorted(features.items()):
        covered_by = coverage.get(fid, [])
        if f["priority"] == "indispensable" and not covered_by:
            errors.append(f"fonctionnalité {fid} (indispensable) : couverte par aucune story")
        elif f["priority"] == "souhaitable" and not covered_by and f["deferred_by"] is None:
            errors.append(f"fonctionnalité {fid} (souhaitable) : ni couverte ni reportée (deferred_by)")
        elif f["priority"] == "apres" and covered_by:
            errors.append(
                f"fonctionnalité {fid} (après bêta) : couverte par {', '.join(covered_by)} ; changer sa priorité par une DEC"
            )
    cycle = find_cycle(stories)
    if cycle:
        errors.append(f"cycle de dépendances : {' -> '.join(cycle)}")


def feature_coverage(stories):
    coverage = {}
    for key, s in sorted(stories.items()):
        for fid in s["features"]:
            coverage.setdefault(fid, []).append(key)
    return coverage


def critical_path(stories, keys=None):
    """Longest dependency chain weighted by size points (XS=1, S=2, M=3). Assumes no cycle.

    `keys` restricts the graph to a subset of stories (e.g. everything due up to a milestone)."""
    allowed = set(stories) if keys is None else set(keys) & set(stories)
    memo = {}

    def best(key):
        if key in memo:
            return memo[key]
        s = stories[key]
        own = SIZE_POINTS.get(s["size"], 0)
        chain, weight = [], 0
        for dep in s["depends_on"]:
            if dep in allowed:
                dep_chain, dep_weight = best(dep)
                if dep_weight > weight:
                    chain, weight = dep_chain, dep_weight
        memo[key] = (chain + [key], weight + own)
        return memo[key]

    result = ([], 0)
    for key in sorted(allowed):
        candidate = best(key)
        if candidate[1] > result[1]:
            result = candidate
    return result


def analyse(data, base_dir=REPO_ROOT):
    """Validate a parsed backlog. Returns (errors, model) where model holds the normalised sections."""
    errors = []
    if not isinstance(data, dict):
        return ["le fichier doit contenir un objet YAML (milestones, features, epics, stories)"], None
    milestones = _check_milestones(data, errors)
    features = _check_features(data, errors)
    epics = _check_epics(data, milestones, features, errors)
    stories = _check_stories(data, milestones, features, epics, Path(base_dir), errors)
    _check_cross(stories, epics, milestones, features, errors)
    model = {"milestones": milestones, "features": features, "epics": epics, "stories": stories}
    return errors, model


def validate(data, base_dir=REPO_ROOT):
    return analyse(data, base_dir)[0]


def summary_markdown(data, model):
    stories, epics = model["stories"], model["epics"]
    lines = [f"- Épics : {len(epics)} ; stories : {len(stories)}", ""]
    lines.append("| Jalon | Stories | Points (XS=1, S=2, M=3) |")
    lines.append("|---|---|---|")
    for key in model["milestones"]:
        own = [s for s in stories.values() if s["milestone"] == key]
        lines.append(f"| {key} | {len(own)} | {sum(SIZE_POINTS[s['size']] for s in own)} |")
    lines += ["", "| Priorité | Stories |", "|---|---|"]
    for p in PRIORITIES:
        lines.append(f"| {p} | {sum(1 for s in stories.values() if s['priority'] == p)} |")
    lines += ["", "| Épic | Stories | Points |", "|---|---|---|"]
    for key in sorted(epics):
        own = [s for s in stories.values() if s["epic"] == key]
        lines.append(f"| {key} | {len(own)} | {sum(SIZE_POINTS[s['size']] for s in own)} |")
    lines += ["", "Chemins critiques (chaîne de dépendances la plus lourde en points), cumulés jusqu'à chaque jalon :", ""]
    for key, due in model["milestones"].items():
        subset = [k for k, s in stories.items() if model["milestones"].get(s["milestone"]) <= due]
        chain, weight = critical_path(stories, subset)
        path = " → ".join(f"{k} ({stories[k]['size']})" for k in chain)
        lines.append(f"- jusqu'à {key} ({len(chain)} stories, {weight} points) : {path}")
    lines += ["", "| F-id | Priorité A1 | Stories |", "|---|---|---|"]
    coverage = feature_coverage(stories)
    for fid, f in sorted(model["features"].items()):
        covered = ", ".join(coverage.get(fid, [])) or f"reportée ({f['deferred_by']})"
        lines.append(f"| {fid} | {f['priority']} | {covered} |")
    return "\n".join(lines)


def main(argv=None):
    parser = argparse.ArgumentParser(description="Valide le plan de backlog bêta (YAML).")
    parser.add_argument("path", help="chemin du fichier YAML (docs/backlog/BACKLOG_BETA.yaml)")
    parser.add_argument("--summary", action="store_true", help="affiche un rapport Markdown si le fichier est valide")
    parser.add_argument(
        "--root", default=str(REPO_ROOT), help="racine du dépôt pour résoudre les chemins de detail (défaut : dépôt)"
    )
    args = parser.parse_args(argv)
    try:
        with open(args.path, encoding="utf-8") as handle:
            data = load_text(handle.read())
    except (OSError, yaml.YAMLError) as exc:
        print(f"ERREUR : lecture impossible de {args.path} : {exc}", file=sys.stderr)
        return 1
    errors, model = analyse(data, Path(args.root))
    if errors:
        for err in errors:
            print(f"ERREUR : {err}", file=sys.stderr)
        print(f"{len(errors)} erreur(s) dans {args.path}", file=sys.stderr)
        return 1
    print(f"OK : {args.path} ({len(model['epics'])} épics, {len(model['stories'])} stories)")
    if args.summary:
        print()
        print(summary_markdown(data, model))
    return 0


if __name__ == "__main__":
    sys.exit(main())
