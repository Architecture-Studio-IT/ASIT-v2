import { expect, test } from '@playwright/test';
import { EditorPage } from '../pages/editor.page';

let editor: EditorPage;

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Nom').fill('Points de passage');
  await page.getByRole('button', { name: 'Créer le projet' }).click();
  editor = new EditorPage(page);
});

const exported = async () =>
  editor.exportedLinks((await editor.export('SVG')).bytes.toString('utf8'));

test('détourne un lien à la souris, l’annule, l’enregistre, le rouvre et l’exporte', async ({
  page,
}) => {
  await editor.linkedPair();
  const automatic = await editor.editorLinks();
  await editor.detour();
  const detour = await editor.editorLinks();
  expect(detour).not.toEqual(automatic);

  // Un déplacement compte pour une seule étape d'annulation.
  const [left, right] = await editor.linkSpan();
  await editor.dragBy(editor.waypoints, 64, 0);
  await expect.poll(() => editor.linkSpan()).toEqual([left, right + 64]);
  await editor.undoButton.click();
  await expect.poll(() => editor.editorLinks()).toEqual(detour);
  await editor.undoButton.click();
  await expect.poll(() => editor.editorLinks()).toEqual(automatic);
  await page.keyboard.press('Control+y');
  await expect.poll(() => editor.editorLinks()).toEqual(detour);
  expect(await exported()).toEqual(detour);

  await page.keyboard.press('Control+s');
  await editor.backButton.click();
  await page.reload();
  await page.getByRole('button', { name: /Ouvrir/ }).click();
  await expect.poll(() => editor.editorLinks()).toEqual(detour);
  expect(await exported()).toEqual(detour);
});

test('ajoute un point en glissant le trait, le supprime par double-clic et réinitialise', async ({
  page,
}) => {
  await editor.detouredPair();
  const first = await editor.waypoints.boundingBox();
  if (!first) throw new Error('Poignée absente');
  // Le trait vertical passe par la poignée : on le saisit plus bas.
  await page.mouse.move(first.x + 12, first.y + 42);
  await page.mouse.down();
  await page.mouse.move(first.x + 76, first.y + 42, { steps: 8 });
  await page.mouse.up();
  await expect(editor.waypoints).toHaveCount(2);
  await editor.waypoints.first().dblclick();
  await expect(editor.waypoints).toHaveCount(1);
  await editor.properties.getByRole('button', { name: 'Réinitialiser le parcours' }).click();
  await expect(editor.waypoints).toHaveCount(0);
  await expect(editor.canvas.locator('.react-flow__edge')).toHaveCount(1);
});

test('le lien reste affiché pendant tout le geste', async ({ page }) => {
  await editor.linkedPair();
  const label = await editor.canvas.locator('.link-label > span').boundingBox();
  if (!label) throw new Error('Étiquette absente');
  await page.evaluate(() => {
    const seen = { frames: 0, missing: 0 };
    Object.assign(window, { seen });
    const look = () => {
      seen.frames++;
      if (!document.querySelector('.react-flow__edge-path')) seen.missing++;
      requestAnimationFrame(look);
    };
    look();
  });
  await page.mouse.move(label.x + 10, label.y + 10);
  await page.mouse.down();
  await page.mouse.move(label.x + 200, label.y + 10, { steps: 30 });
  const seen = await page.evaluate(
    () => (window as unknown as { seen: { frames: number; missing: number } }).seen,
  );
  await page.mouse.up();
  expect(seen.frames).toBeGreaterThan(5);
  expect(seen.missing).toBe(0);
});

test('au clavier seul : ajouter, déplacer et supprimer un point sans supprimer le lien', async ({
  page,
}) => {
  await editor.linkedPair();
  const automatic = await editor.editorLinks();
  const add = editor.properties.getByRole('button', { name: 'Ajouter un point de passage' });
  await add.focus();
  await page.keyboard.press('Enter');
  await expect(editor.waypoints).toHaveCount(1);
  const paths = async () => (await editor.editorLinks()).map(({ path }) => path);
  expect(await paths()).toEqual(automatic.map(({ path }) => path));

  for (let tab = 0; tab < 40; tab++) {
    if (await editor.waypoints.evaluate((handle) => handle === document.activeElement)) break;
    await page.keyboard.press('Shift+Tab');
  }
  await expect(editor.waypoints).toBeFocused();
  for (let step = 0; step < 10; step++) await page.keyboard.press('ArrowRight');
  await expect.poll(paths).not.toEqual(automatic.map(({ path }) => path));
  await page.keyboard.press('Delete');
  await expect(editor.waypoints).toHaveCount(0);
  await expect.poll(() => editor.editorLinks()).toEqual(automatic);
});

test('cliquer sur un lien sélectionné n’ajoute pas de point', async () => {
  await editor.linkedPair();
  await editor.selectLink();
  await editor.selectLink();
  await expect(editor.waypoints).toHaveCount(0);
  await expect(editor.undoButton).toBeEnabled();
});

test('la disposition automatique efface les points, en une étape annulable', async () => {
  await editor.detouredPair();
  const detour = await editor.editorLinks();
  await editor.autoLayoutButton.click();
  await expect(editor.waypoints).toHaveCount(0);
  await editor.undoButton.click();
  await expect.poll(() => editor.editorLinks()).toEqual(detour);
});
