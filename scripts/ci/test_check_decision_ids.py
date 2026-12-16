import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_decision_ids import check  # noqa: E402


def lines(text):
    return text.strip("\n").splitlines(keepends=True)


VALID = """
# Journal
## DEC-0001 — Premier
- Statut : Remplacée par DEC-0002
## DEC-0002 — Second
- Statut : Active
"""


class CheckDecisionIds(unittest.TestCase):
    def test_valid(self):
        self.assertEqual(check(lines(VALID)), [])

    def test_bad_title_format(self):
        errs = check(lines("## DEC-12 — Court\n## DEC-0003 - tiret court\n"))
        self.assertEqual(len(errs), 2)
        self.assertIn("ligne 1", errs[0])

    def test_duplicate_id(self):
        errs = check(lines("## DEC-0001 — A\n## DEC-0001 — B\n"))
        self.assertTrue(any("déjà utilisé" in e and "ligne 2" in e for e in errs))

    def test_not_increasing(self):
        errs = check(lines("## DEC-0002 — A\n## DEC-0001 — B\n"))
        self.assertTrue(any("strictement supérieur" in e and "ligne 2" in e for e in errs))

    def test_unknown_reference(self):
        errs = check(lines("## DEC-0001 — A\n- Statut : Remplacée par DEC-0009\n"))
        self.assertTrue(any("inexistant" in e and "ligne 2" in e for e in errs))

    def test_fenced_example_ignored(self):
        self.assertEqual(check(lines("```\n## DEC-0007 — Titre court\n```\n## DEC-0001 — A\n")), [])

    def test_real_journal(self):
        path = os.path.join(os.path.dirname(__file__), "..", "..", "docs", "decisions", "JOURNAL.md")
        with open(path, encoding="utf-8") as f:
            self.assertEqual(check(f.readlines()), [])


if __name__ == "__main__":
    unittest.main()
