import { expect, test } from '@playwright/test';
import { EditorPage } from '../pages/editor.page';
import { ProjectsPage } from '../pages/projects.page';

test('l’export trace les liens de l’exemple comme l’éditeur, dans les deux vues', async ({
  page,
}) => {
  await page.goto('/');
  await new ProjectsPage(page).loadSample();
  const editor = new EditorPage(page);
  for (const view of ['Réseau', 'Fonctionnel'] as const) {
    await editor.switchView(view);
    const shown = await editor.editorLinks();
    expect(shown.length).toBeGreaterThan(3);
    const first = (await editor.export('SVG')).bytes.toString('utf8');
    expect(await editor.exportedLinks(first)).toEqual(shown);
    expect((await editor.export('SVG')).bytes.toString('utf8')).toBe(first);
  }
});

test('l’export suit un point de connexion déplacé', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Nom').fill('Points de connexion');
  await page.getByRole('button', { name: 'Créer le projet' }).click();
  const editor = new EditorPage(page);
  await editor.linkedPair();
  const before = await editor.editorLinks();
  const exported = async () =>
    editor.exportedLinks((await editor.export('SVG')).bytes.toString('utf8'));
  expect(await exported()).toEqual(before);
  await editor.moveSourceToRight('A');
  await expect.poll(() => editor.editorLinks()).not.toEqual(before);
  const after = await exported();
  expect(after).toHaveLength(1);
  await expect.poll(() => editor.editorLinks()).toEqual(after);
});
