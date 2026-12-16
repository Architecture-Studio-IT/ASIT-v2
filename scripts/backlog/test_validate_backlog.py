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
    analyse,
    critical_path,
    find_cycle,
    load_text,
    main,
    summary_markdown,
    validate,
)

REAL_BACKLOG = REPO_ROOT / "docs" / "backlog" / "BACKLOG_BETA.yaml"


def story(key, **overrides):
    base = {
        "key": key,
        "epic": "EP01",
        "title": "Faire une chose utile",
        "type": "story",
        "features": [],
        "depends_on": [],
        "priority": "P0",
        "size": "S",
        "milestone": "M1",
        "areas": ["backend"],
        "detail": "todo",
    }
    base.update(overrides)
    return base


def valid_backlog():
    return {
        "milestones": [
            {"key": "M1", "title": "M1 Fondations", "due": "2027-01-10", "description": "a"},
            {"key": "M2", "title": "M2 Cœur", "due": "2027-02-01", "description": "b"},
        ],
        "features": [
            {"id": "F01", "title": "Compte", "priority": "indispensable"},
            {"id": "F08", "title": "Lien externe", "priority": "souhaitable", "deferred_by": "DEC-0034"},
            {"id": "F26", "title": "Scan réseau", "priority": "apres", "deferred_by": "DEC-0034"},
        ],
        "epics": [
            {"key": "EP01", "title": "Socle", "goal": "Base", "features": [], "milestone": "M1"},
            {"key": "EP02", "title": "Comptes", "goal": "Comptes", "features": ["F01"], "milestone": "M2"},
        ],
        "retired": [],
        "stories": [
            story("US-001"),
            story("US-002", depends_on=["US-001"]),
            story("US-003", epic="EP02", features=["F01"], depends_on=["US-002"], milestone="M2", size="M"),
        ],
    }


def errors_for(mutate):
    data = valid_backlog()
    mutate(data)
    return validate(data)


def story_by_key(data, key):
    return next(s for s in data["stories"] if s["key"] == key)


class ValidBacklog(unittest.TestCase):
    def test_minimal_backlog_is_valid(self):
        self.assertEqual(validate(valid_backlog()), [])

    def test_real_backlog_is_valid(self):
        data = load_text(REAL_BACKLOG.read_text(encoding="utf-8"))
        self.assertEqual(validate(data), [])

    def test_main_returns_zero_and_prints_summary(self):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            self.assertEqual(main([str(REAL_BACKLOG), "--summary"]), 0)
        self.assertIn("Chemins critiques", out.getvalue())


class KeysAndFormats(unittest.TestCase):
    def test_duplicate_story_key(self):
        errs = errors_for(lambda d: d["stories"].append(story("US-001")))
        self.assertTrue(any("US-001" in e and "dupliquée" in e for e in errs), errs)

    def test_bad_story_key_format(self):
        errs = errors_for(lambda d: d["stories"].append(story("US-12")))
        self.assertTrue(any("format attendu US-<nnn>" in e for e in errs), errs)

    def test_bad_epic_key_format(self):
        errs = errors_for(lambda d: d["epics"].append({"key": "E3", "title": "x", "goal": "y", "milestone": "M1"}))
        self.assertTrue(any("format attendu EP<nn>" in e for e in errs), errs)

    def test_duplicate_epic_key(self):
        errs = errors_for(lambda d: d["epics"].append(copy.deepcopy(d["epics"][0])))
        self.assertTrue(any("EP01" in e and "dupliquée" in e for e in errs), errs)

    def test_retired_key_cannot_be_reused(self):
        errs = errors_for(lambda d: d.__setitem__("retired", ["US-002"]))
        self.assertTrue(any("US-002" in e and "retired" in e for e in errs), errs)

    def test_title_too_long(self):
        errs = errors_for(lambda d: story_by_key(d, "US-001").__setitem__("title", "x" * 81))
        self.assertTrue(any("81 caractères" in e for e in errs), errs)

    def test_size_l_is_refused_with_hint(self):
        errs = errors_for(lambda d: story_by_key(d, "US-001").__setitem__("size", "L"))
        self.assertTrue(any("redécoupée" in e for e in errs), errs)

    def test_invalid_priority_and_type(self):
        def mutate(d):
            story_by_key(d, "US-001").update(priority="P3", type="epic")

        errs = errors_for(mutate)
        self.assertTrue(any("priorité invalide" in e for e in errs), errs)
        self.assertTrue(any("type invalide" in e for e in errs), errs)

    def test_unknown_area(self):
        errs = errors_for(lambda d: story_by_key(d, "US-001").__setitem__("areas", ["cuisine"]))
        self.assertTrue(any("areas" in e for e in errs), errs)

    def test_issue_must_be_positive_int(self):
        errs = errors_for(lambda d: story_by_key(d, "US-001").__setitem__("issue", "12"))
        self.assertTrue(any("issue" in e for e in errs), errs)
        self.assertEqual(errors_for(lambda d: story_by_key(d, "US-001").__setitem__("issue", 12)), [])

    def test_duplicate_yaml_mapping_key_is_rejected(self):
        with self.assertRaises(Exception) as ctx:
            load_text("stories:\n  - key: US-001\n    key: US-002\n")
        self.assertIn("dupliquée", str(ctx.exception))


class References(unittest.TestCase):
    def test_unknown_epic(self):
        errs = errors_for(lambda d: story_by_key(d, "US-001").__setitem__("epic", "EP99"))
        self.assertTrue(any("épic inconnu" in e for e in errs), errs)

    def test_unknown_milestone(self):
        errs = errors_for(lambda d: story_by_key(d, "US-001").__setitem__("milestone", "M9"))
        self.assertTrue(any("jalon inconnu" in e for e in errs), errs)

    def test_unknown_feature(self):
        errs = errors_for(lambda d: story_by_key(d, "US-003").__setitem__("features", ["F01", "F99"]))
        self.assertTrue(any("F99" in e for e in errs), errs)

    def test_unknown_dependency(self):
        errs = errors_for(lambda d: story_by_key(d, "US-002").__setitem__("depends_on", ["US-404"]))
        self.assertTrue(any("dépendance inconnue US-404" in e for e in errs), errs)

    def test_self_dependency(self):
        errs = errors_for(lambda d: story_by_key(d, "US-001").__setitem__("depends_on", ["US-001"]))
        self.assertTrue(any("elle-même" in e for e in errs), errs)

    def test_epic_without_story(self):
        errs = errors_for(
            lambda d: d["epics"].append({"key": "EP03", "title": "Vide", "goal": "g", "features": [], "milestone": "M2"})
        )
        self.assertTrue(any("EP03" in e and "aucune story" in e for e in errs), errs)

    def test_missing_detail_file(self):
        errs = errors_for(lambda d: story_by_key(d, "US-001").__setitem__("detail", "docs/backlog/absent/US-001.md"))
        self.assertTrue(any("n'existe pas" in e for e in errs), errs)

    def test_existing_detail_file_and_mapping_are_accepted(self):
        with tempfile.TemporaryDirectory() as root:
            Path(root, "US-001.md").write_text("# US-001\n", encoding="utf-8")
            data = valid_backlog()
            story_by_key(data, "US-001")["detail"] = "US-001.md"
            story_by_key(data, "US-002")["detail"] = {"description": "En tant que…"}
            self.assertEqual(validate(data, base_dir=root), [])


class Graph(unittest.TestCase):
    def test_cycle_is_reported(self):
        errs = errors_for(lambda d: story_by_key(d, "US-001").__setitem__("depends_on", ["US-002"]))
        self.assertTrue(any("cycle de dépendances" in e and "US-001" in e and "US-002" in e for e in errs), errs)

    def test_find_cycle_returns_closed_path(self):
        stories = {
            "US-001": {"depends_on": ["US-003"]},
            "US-002": {"depends_on": ["US-001"]},
            "US-003": {"depends_on": ["US-002"]},
        }
        cycle = find_cycle(stories)
        self.assertEqual(cycle[0], cycle[-1])
        self.assertEqual(set(cycle), {"US-001", "US-002", "US-003"})

    def test_no_cycle(self):
        self.assertIsNone(find_cycle({"US-001": {"depends_on": []}, "US-002": {"depends_on": ["US-001"]}}))

    def test_dependency_planned_later_is_refused(self):
        def mutate(d):
            story_by_key(d, "US-001").update(milestone="M2")

        errs = errors_for(mutate)
        self.assertTrue(any("planifiée plus tard" in e for e in errs), errs)

    def test_dependency_with_lower_priority_is_refused(self):
        errs = errors_for(lambda d: story_by_key(d, "US-001").__setitem__("priority", "P2"))
        self.assertTrue(any("priorité plus basse" in e for e in errs), errs)

    def test_story_after_its_epic_milestone_is_refused(self):
        def mutate(d):
            d["epics"][0]["milestone"] = "M1"
            story_by_key(d, "US-002").update(milestone="M2")

        errs = errors_for(mutate)
        self.assertTrue(any("postérieur au jalon de son épic" in e for e in errs), errs)

    def test_critical_path_uses_size_points(self):
        stories = {
            "US-001": {"size": "M", "depends_on": []},
            "US-002": {"size": "XS", "depends_on": []},
            "US-003": {"size": "S", "depends_on": ["US-001", "US-002"]},
        }
        self.assertEqual(critical_path(stories), (["US-001", "US-003"], 5))
        self.assertEqual(critical_path(stories, ["US-002", "US-003"]), (["US-002", "US-003"], 3))


class Coverage(unittest.TestCase):
    def test_indispensable_feature_must_be_covered(self):
        def mutate(d):
            d["features"].append({"id": "F02", "title": "Projets", "priority": "indispensable"})

        errs = errors_for(mutate)
        self.assertTrue(any("F02 (indispensable)" in e for e in errs), errs)

    def test_desirable_feature_covered_or_deferred(self):
        def mutate(d):
            del d["features"][1]["deferred_by"]

        errs = errors_for(mutate)
        self.assertTrue(any("F08 (souhaitable)" in e for e in errs), errs)

    def test_after_beta_feature_needs_decision(self):
        def mutate(d):
            del d["features"][2]["deferred_by"]

        errs = errors_for(mutate)
        self.assertTrue(any("F26" in e and "deferred_by" in e for e in errs), errs)

    def test_after_beta_feature_must_not_be_covered(self):
        def mutate(d):
            d["epics"][1]["features"].append("F26")
            story_by_key(d, "US-003")["features"].append("F26")

        errs = errors_for(mutate)
        self.assertTrue(any("F26 (après bêta)" in e for e in errs), errs)

    def test_story_feature_must_belong_to_its_epic(self):
        def mutate(d):
            story_by_key(d, "US-001")["features"] = ["F01"]

        errs = errors_for(mutate)
        self.assertTrue(any("absentes de son épic EP01" in e for e in errs), errs)

    def test_epic_feature_must_be_covered_by_its_stories(self):
        def mutate(d):
            d["epics"][0]["features"] = ["F01"]

        errs = errors_for(mutate)
        self.assertTrue(any("épic EP01" in e and "couvertes par aucune" in e for e in errs), errs)


class Milestones(unittest.TestCase):
    def test_milestones_must_be_in_increasing_order(self):
        errs = errors_for(lambda d: d["milestones"][1].__setitem__("due", "2027-01-01"))
        self.assertTrue(any("strictement croissante" in e for e in errs), errs)

    def test_invalid_due_date(self):
        errs = errors_for(lambda d: d["milestones"][0].__setitem__("due", "demain"))
        self.assertTrue(any("date « due »" in e for e in errs), errs)

    def test_summary_lists_coverage_and_critical_paths(self):
        data = valid_backlog()
        errors, model = analyse(data)
        self.assertEqual(errors, [])
        text = summary_markdown(data, model)
        self.assertIn("| F01 | indispensable | US-003 |", text)
        self.assertIn("reportée (DEC-0034)", text)
        self.assertIn("jusqu'à M2 (3 stories, 7 points)", text)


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
