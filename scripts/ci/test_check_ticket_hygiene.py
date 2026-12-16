import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_ticket_hygiene import check, is_source_file, is_test_file  # noqa: E402

BODY = "Closes #12\n\n## Résumé\nOK"
SRC = "packages/domain/src/diff.ts"
TEST = "packages/domain/src/diff.test.ts"


class Classification(unittest.TestCase):
    def test_sources(self):
        for path in [SRC, "apps/api/src/app.ts", "packages/ui-react/src/home.tsx", "scripts/ci/check.py",
                     "apps/api/drizzle/0001_x.sql", "apps/desktop/src/main/index.ts"]:
            self.assertTrue(is_source_file(path), path)

    def test_not_sources(self):
        for path in ["docs/a.md", "package.json", ".github/workflows/ci.yml", "pnpm-lock.yaml",
                     "packages/domain/package.json", "apps/web/vite.config.ts", "packages/x/vitest.config.ts",
                     "packages/x/src/types.d.ts", "README.md", "deploy/Caddyfile", TEST]:
            self.assertFalse(is_source_file(path), path)

    def test_tests(self):
        for path in [TEST, "packages/ui-react/src/a.test.tsx", "e2e/web/home.spec.ts", "apps/api/test/helpers.ts",
                     "scripts/ci/test_check.py", "scripts/ci/check_test.py", "packages/x/src/__tests__/a.ts",
                     "packages/domain/src/x.bench.ts", "scripts/arch/arch-rules.test.ts"]:
            self.assertTrue(is_test_file(path), path)
        self.assertFalse(is_test_file(SRC))
        self.assertFalse(is_test_file("packages/test-kit/src/index.ts"))


class TicketReference(unittest.TestCase):
    def test_accepts_closes(self):
        self.assertEqual(check(BODY, set(), [TEST]), [])

    def test_accepts_other_github_keywords(self):
        for body in ["fixes #3", "Resolves #4", "closed #5", "Closes: #6"]:
            self.assertEqual(check(body, set(), []), [], body)

    def test_rejects_missing_reference(self):
        self.assertEqual(len(check("Rien à signaler", set(), [])), 1)
        self.assertEqual(len(check("", set(), [])), 1)
        self.assertEqual(len(check(None, set(), [])), 1)

    def test_rejects_empty_template_reference(self):
        self.assertEqual(len(check("Closes #\n\n## Résumé", set(), [])), 1)

    def test_ignores_reference_inside_html_comment(self):
        self.assertEqual(len(check("<!-- Closes #1 -->\nTexte", set(), [])), 1)


class TestsRule(unittest.TestCase):
    def test_source_without_test_fails(self):
        errors = check(BODY, set(), [SRC, "docs/a.md"])
        self.assertEqual(len(errors), 1)
        self.assertIn(SRC, errors[0])

    def test_source_with_test_passes(self):
        self.assertEqual(check(BODY, set(), [SRC, TEST]), [])

    def test_docs_only_passes(self):
        self.assertEqual(check(BODY, set(), ["docs/a.md", ".github/workflows/ci.yml", "package.json"]), [])

    def test_deleting_source_without_test_fails(self):
        self.assertEqual(len(check(BODY, set(), [SRC])), 1)

    def test_exemption_with_label_and_justification(self):
        body = BODY + "\nJustification : renommage de variables sans effet observable"
        self.assertEqual(check(body, {"no-tests-needed"}, [SRC]), [])

    def test_exemption_label_without_justification_fails(self):
        errors = check(BODY, {"no-tests-needed"}, [SRC])
        self.assertEqual(len(errors), 1)
        self.assertIn("Justification", errors[0])

    def test_exemption_justification_too_short_fails(self):
        self.assertEqual(len(check(BODY + "\nJustification : ok", {"no-tests-needed"}, [SRC])), 1)

    def test_justification_without_label_does_not_exempt(self):
        body = BODY + "\nJustification : renommage de variables sans effet observable"
        self.assertEqual(len(check(body, set(), [SRC])), 1)

    def test_both_errors_reported(self):
        self.assertEqual(len(check("", set(), [SRC])), 2)

    def test_long_file_list_is_truncated(self):
        files = [f"packages/domain/src/f{i}.ts" for i in range(9)]
        message = check(BODY, set(), files)[0]
        self.assertIn("9 fichier(s)", message)
        self.assertIn("…", message)


if __name__ == "__main__":
    unittest.main()
