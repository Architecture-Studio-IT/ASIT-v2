import os
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_docs import check, check_anchors, check_features_readme, check_links, slugify  # noqa: E402


def write(base, rel, text):
    path = base / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


class CheckDocsLinks(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)

    def test_valid_relative_link(self):
        write(self.tmp, "a.md", "Voir [b](b.md).\n")
        write(self.tmp, "b.md", "Voir [a](a.md).\n")
        self.assertEqual(check_links(self.tmp), [])

    def test_valid_link_in_subfolder(self):
        write(self.tmp, "docs/README.md", "Voir [technique](technique/DEV.md).\n")
        write(self.tmp, "docs/technique/DEV.md", "OK\n")
        self.assertEqual(check_links(self.tmp / "docs"), [])

    def test_broken_link_names_file_and_target(self):
        write(self.tmp, "a.md", "Voir [b](b.md).\n")
        errors = check_links(self.tmp)
        self.assertEqual(len(errors), 1)
        self.assertIn("a.md", errors[0])
        self.assertIn("b.md", errors[0])

    def test_link_to_file_with_anchor(self):
        write(self.tmp, "a.md", "Voir [titre](b.md#titre-principal).\n")
        write(self.tmp, "b.md", "# Titre principal\n")
        self.assertEqual(check_links(self.tmp), [])
        self.assertEqual(check_anchors(self.tmp), [])

    def test_link_to_folder(self):
        write(self.tmp, "a.md", "Voir [dossier](sous/).\n")
        write(self.tmp, "sous/b.md", "OK\n")
        self.assertEqual(check_links(self.tmp), [])

    def test_external_links_ignored(self):
        write(self.tmp, "a.md", "[site](https://example.com) [racine](/absolu.md) [mail](mailto:a@b.c)\n")
        self.assertEqual(check_links(self.tmp), [])


class CheckDocsAnchors(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)

    def test_anchor_present(self):
        write(self.tmp, "a.md", "Voir [section](b.md#mise-en-place).\n")
        write(self.tmp, "b.md", "# Mise en place\n## Sous-partie\n")
        self.assertEqual(check_anchors(self.tmp), [])

    def test_anchor_absent(self):
        write(self.tmp, "a.md", "Voir [section](b.md#inexistante).\n")
        write(self.tmp, "b.md", "# Mise en place\n")
        errors = check_anchors(self.tmp)
        self.assertEqual(len(errors), 1)
        self.assertIn("a.md", errors[0])
        self.assertIn("#inexistante", errors[0])

    def test_anchor_with_punctuation_and_accents(self):
        write(self.tmp, "a.md", "Voir [dépannage](b.md#dépannage-).\n")
        write(self.tmp, "b.md", "## Dépannage !\n")
        self.assertEqual(check_anchors(self.tmp), [])

    def test_anchor_without_punctuation_suffix_matches(self):
        write(self.tmp, "a.md", "Voir [section](b.md#installation-une-commande).\n")
        write(self.tmp, "b.md", "## Installation (une commande)\n")
        self.assertEqual(check_anchors(self.tmp), [])

    def test_anchor_without_file_part_ignored(self):
        write(self.tmp, "a.md", "Voir [section](#ma-section).\n")
        write(self.tmp, "b.md", "# Autre\n")
        self.assertEqual(check_anchors(self.tmp), [])


class CheckDocsFeatures(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)

    def test_feature_folder_with_readme_ok(self):
        write(self.tmp, "features/editeur/README.md", "# Éditeur\n")
        self.assertEqual(check_features_readme(self.tmp), [])

    def test_feature_folder_without_readme_fails(self):
        write(self.tmp, "features/orphelin/page.md", "# Page\n")
        errors = check_features_readme(self.tmp)
        self.assertEqual(len(errors), 1)
        self.assertIn("orphelin", errors[0])
        self.assertIn("README.md", errors[0])

    def test_features_folder_missing_is_ok(self):
        self.assertEqual(check_features_readme(self.tmp), [])


class CheckDocsWhole(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)

    def test_real_docs(self):
        repo = Path(__file__).resolve().parents[2]
        self.assertEqual(check(repo / "docs"), [])

    def test_slugify_github_rules(self):
        # GitHub : ponctuation retirée, espaces conservés puis convertis en tirets.
        self.assertEqual(slugify("Mise en place !"), "mise-en-place-")
        self.assertEqual(slugify("Dépannage"), "dépannage")
        self.assertEqual(slugify("Sous-partie (a/b)"), "sous-partie-ab")


if __name__ == "__main__":
    unittest.main()