import contextlib
import copy
import io
import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from validate_backlog import (  # noqa: E402
    REPO_ROOT,
    STORIES_DIR,
    analyse,
    critical_path,
    find_cycle,
    load_text,
    main,
    summary_markdown,
    validate,
)

REAL_BACKLOG = REPO_ROOT / "docs" / "technique" / "backlog" / "BACKLOG_MVP.yaml"


def story(key, **overrides):
    base = {
        "key": key,
        "epic": "EP01",
        "title": "Faire une chose utile",
        "type": "story",
        "depends_on": [],
        "priority": "P0",
        "size": "S",
        "milestone": "M1",
        "areas": ["frontend"],
        "detail": f"{STORIES_DIR}/{key}.md",
    }
    base.update(overrides)
    return base


def valid_backlog():
    return {
        "milestones": [
            {"key": "M1", "title": "Démo 18/12", "due": "2026-12-18", "description": "a"},
            {"key": "M2", "title": "Suite", "due": "2027-01-31", "description": "b"},
        ],
        "epics": [
            {"key": "EP01", "title": "Socle", "goal": "Base", "milestone": "M2"},
            {"key": "EP02", "title": "Éditeur", "goal": "Éditer", "milestone": "M2"},
        ],
        "retired": [],
        "stories": [
            story("MVP-001"),
            story("MVP-002", depends_on=["MVP-001"]),
            story("MVP-003", epic="EP02", depends_on=["MVP-002"], milestone="M2", priority="P2", size="M"),
        ],
    }


class TempRoot:
    """Temporary repository root holding one detail file per story of `data`."""

    def __init__(self, data):
        self._tmp = tempfile.TemporaryDirectory()
        self.path = Path(self._tmp.name)
        directory = self.path / STORIES_DIR
        directory.mkdir(parents=True)
        for s in data["stories"]:
            (directory / f"{s['key']}.md").write_text(f"# {s['key']}\n", encoding="utf-8")

    def cleanup(self):
        self._tmp.cleanup()


def errors_for(mutate):
    data = valid_backlog()
    root = TempRoot(data)  # files match the unmodified stories
    try:
        mutate(data)
        return validate(data, base_dir=root.path)
    finally:
        root.cleanup()


def story_by_key(data, key):
    return next(s for s in data["stories"] if s["key"] == key)


class ValidBacklog(unittest.TestCase):
    def test_minimal_backlog_is_valid(self):
        self.assertEqual(errors_for(lambda d: None), [])

    def test_real_backlog_is_valid(self):
        data = load_text(REAL_BACKLOG.read_text(encoding="utf-8"))
        self.assertEqual(validate(data), [])

    def test_real_backlog_size_is_within_mvp_bounds(self):
        # Plafond relevé de 15 à 20 par DEC-0056 (stories de suite ajoutées après la démo).
        data = load_text(REAL_BACKLOG.read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(data["stories"]), 10)
        self.assertLessEqual(len(data["stories"]), 20)

    def test_main_returns_zero_and_prints_summary(self):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            self.assertEqual(main([str(REAL_BACKLOG), "--summary"]), 0)
        self.assertIn("Chemins critiques", out.getvalue())
        self.assertIn("lançables en parallèle", out.getvalue())


class KeysAndFormats(unittest.TestCase):
    def test_duplicate_story_key(self):
        errs = errors_for(lambda d: d["stories"].append(story("MVP-001")))
        self.assertTrue(any("MVP-001" in e and "dupliquée" in e for e in errs), errs)

    def test_bad_story_key_format(self):
        errs = errors_for(lambda d: d["stories"].append(story("MVP-12")))
        self.assertTrue(any("format attendu MVP-<nnn>" in e for e in errs), errs)

    def test_old_beta_key_format_is_refused(self):
        errs = errors_for(lambda d: d["stories"].append(story("US-001")))
        self.assertTrue(any("format attendu MVP-<nnn>" in e for e in errs), errs)

    def test_bad_epic_key_format(self):
        errs = errors_for(lambda d: d["epics"].append({"key": "E3", "title": "x", "goal": "y", "milestone": "M1"}))
        self.assertTrue(any("format attendu EP<nn>" in e for e in errs), errs)

    def test_duplicate_epic_key(self):
        errs = errors_for(lambda d: d["epics"].append(copy.deepcopy(d["epics"][0])))
        self.assertTrue(any("EP01" in e and "dupliquée" in e for e in errs), errs)

    def test_retired_key_cannot_be_reused(self):
        errs = errors_for(lambda d: d.__setitem__("retired", ["MVP-002"]))
        self.assertTrue(any("MVP-002" in e and "retired" in e for e in errs), errs)

    def test_title_too_long(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-001").__setitem__("title", "x" * 81))
        self.assertTrue(any("81 caractères" in e for e in errs), errs)

    def test_size_l_is_refused_with_hint(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-001").__setitem__("size", "L"))
        self.assertTrue(any("redécoupée" in e for e in errs), errs)

    def test_invalid_priority_and_type(self):
        def mutate(d):
            story_by_key(d, "MVP-001").update(priority="P3", type="epic")

        errs = errors_for(mutate)
        self.assertTrue(any("priorité invalide" in e for e in errs), errs)
        self.assertTrue(any("type invalide" in e for e in errs), errs)

    def test_unknown_area(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-001").__setitem__("areas", ["cuisine"]))
        self.assertTrue(any("areas" in e for e in errs), errs)

    def test_issue_must_be_positive_int(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-001").__setitem__("issue", "12"))
        self.assertTrue(any("issue" in e for e in errs), errs)
        self.assertEqual(errors_for(lambda d: story_by_key(d, "MVP-001").__setitem__("issue", 12)), [])

    def test_duplicate_yaml_mapping_key_is_rejected(self):
        with self.assertRaises(Exception) as ctx:
            load_text("stories:\n  - key: MVP-001\n    key: MVP-002\n")
        self.assertIn("dupliquée", str(ctx.exception))


class References(unittest.TestCase):
    def test_unknown_epic(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-001").__setitem__("epic", "EP99"))
        self.assertTrue(any("épic inconnu" in e for e in errs), errs)

    def test_unknown_milestone(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-001").__setitem__("milestone", "M9"))
        self.assertTrue(any("jalon inconnu" in e for e in errs), errs)

    def test_unknown_dependency(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-002").__setitem__("depends_on", ["MVP-404"]))
        self.assertTrue(any("dépendance inconnue MVP-404" in e for e in errs), errs)

    def test_self_dependency(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-001").__setitem__("depends_on", ["MVP-001"]))
        self.assertTrue(any("elle-même" in e for e in errs), errs)

    def test_epic_without_story(self):
        errs = errors_for(lambda d: d["epics"].append({"key": "EP03", "title": "Vide", "goal": "g", "milestone": "M2"}))
        self.assertTrue(any("EP03" in e and "aucune story" in e for e in errs), errs)


class DetailFiles(unittest.TestCase):
    def test_missing_detail_field(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-001").pop("detail"))
        self.assertTrue(any("detail manquant" in e for e in errs), errs)

    def test_detail_must_point_to_the_story_file(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-001").__setitem__("detail", "todo"))
        self.assertTrue(any("detail doit valoir" in e for e in errs), errs)

    def test_missing_detail_file(self):
        def mutate(d):
            d["stories"].append(story("MVP-004"))

        errs = errors_for(mutate)
        self.assertTrue(any("MVP-004.md" in e and "n'existe pas" in e for e in errs), errs)

    def test_story_file_without_story_is_refused(self):
        data = valid_backlog()
        root = TempRoot(data)
        try:
            (root.path / STORIES_DIR / "MVP-099.md").write_text("# orpheline\n", encoding="utf-8")
            errs = validate(data, base_dir=root.path)
        finally:
            root.cleanup()
        self.assertTrue(any("MVP-099.md" in e and "aucune story" in e for e in errs), errs)


class Graph(unittest.TestCase):
    def test_cycle_is_reported(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-001").__setitem__("depends_on", ["MVP-002"]))
        self.assertTrue(any("cycle de dépendances" in e and "MVP-001" in e and "MVP-002" in e for e in errs), errs)

    def test_find_cycle_returns_closed_path(self):
        stories = {
            "MVP-001": {"depends_on": ["MVP-003"]},
            "MVP-002": {"depends_on": ["MVP-001"]},
            "MVP-003": {"depends_on": ["MVP-002"]},
        }
        cycle = find_cycle(stories)
        self.assertEqual(cycle[0], cycle[-1])
        self.assertEqual(set(cycle), {"MVP-001", "MVP-002", "MVP-003"})

    def test_no_cycle(self):
        self.assertIsNone(find_cycle({"MVP-001": {"depends_on": []}, "MVP-002": {"depends_on": ["MVP-001"]}}))

    def test_dependency_planned_later_is_refused(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-001").update(milestone="M2"))
        self.assertTrue(any("planifiée plus tard" in e for e in errs), errs)

    def test_dependency_with_lower_priority_is_refused(self):
        errs = errors_for(lambda d: story_by_key(d, "MVP-001").__setitem__("priority", "P2"))
        self.assertTrue(any("priorité plus basse" in e for e in errs), errs)

    def test_story_after_its_epic_milestone_is_refused(self):
        def mutate(d):
            d["epics"][0]["milestone"] = "M1"
            story_by_key(d, "MVP-002").update(milestone="M2")

        errs = errors_for(mutate)
        self.assertTrue(any("postérieur au jalon de son épic" in e for e in errs), errs)

    def test_critical_path_uses_size_points(self):
        stories = {
            "MVP-001": {"size": "M", "depends_on": []},
            "MVP-002": {"size": "XS", "depends_on": []},
            "MVP-003": {"size": "S", "depends_on": ["MVP-001", "MVP-002"]},
        }
        self.assertEqual(critical_path(stories), (["MVP-001", "MVP-003"], 5))
        self.assertEqual(critical_path(stories, ["MVP-002", "MVP-003"]), (["MVP-002", "MVP-003"], 3))


class Milestones(unittest.TestCase):
    def test_milestones_must_be_in_increasing_order(self):
        errs = errors_for(lambda d: d["milestones"][1].__setitem__("due", "2026-12-01"))
        self.assertTrue(any("strictement croissante" in e for e in errs), errs)

    def test_invalid_due_date(self):
        errs = errors_for(lambda d: d["milestones"][0].__setitem__("due", "demain"))
        self.assertTrue(any("date « due »" in e for e in errs), errs)

    def test_summary_lists_critical_paths_and_roots(self):
        data = valid_backlog()
        root = TempRoot(data)
        try:
            errors, model = analyse(data, root.path)
        finally:
            root.cleanup()
        self.assertEqual(errors, [])
        text = summary_markdown(data, model)
        self.assertIn("jusqu'à M1 (2 stories, 4 points)", text)
        self.assertIn("jusqu'à M2 (3 stories, 7 points)", text)
        self.assertIn("lançables en parallèle dès le début) : MVP-001", text)


class Robustness(unittest.TestCase):
    def test_non_mapping_document(self):
        self.assertTrue(validate(["pas", "un", "objet"]))

    def test_missing_sections(self):
        errs = validate({})
        self.assertTrue(any("milestones" in e for e in errs), errs)
        self.assertTrue(any("stories" in e for e in errs), errs)

    def test_main_reports_errors(self):
        with tempfile.TemporaryDirectory() as root:
            path = Path(root, "backlog.yaml")
            path.write_text("milestones: []\n", encoding="utf-8")
            err = io.StringIO()
            with contextlib.redirect_stderr(err):
                self.assertEqual(main([str(path)]), 1)
            self.assertIn("ERREUR", err.getvalue())


if __name__ == "__main__":
    unittest.main()
