import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { EditorPage } from '../pages/editor.page';

const createProject = async (page: Page, name: string) => {
  await page.getByLabel('Nom').fill(name);
  await page.getByRole('button', { name: 'Créer le projet' }).click();
};

/** Trois serveurs liés en chaîne, disposés automatiquement. */
async function linkedServers(editor: EditorPage) {
  for (const name of ['A', 'B', 'C']) await editor.addNode('Serveur', name);
  for (const [from, to] of [
    ['A', 'B'],
    ['B', 'C'],
  ] as const)
    await editor
      .node(from)
      .locator('.react-flow__handle.source')
      .dragTo(editor.node(to).locator('.react-flow__handle.target'));
  await expect(editor.canvas.locator('.react-flow__edge')).toHaveCount(2);
  const stacked = await editor.nodePositions();
  await editor.autoLayoutButton.click();
  await expect.poll(() => editor.nodePositions()).not.toEqual(stacked);
  // Le recadrage suit la disposition.
  await expect.poll(() => editor.elementsOutsideCanvas()).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await createProject(page, 'Projet source');
});

test('copie trois éléments liés au clavier, dans le projet puis dans un autre', async ({
  page,
}) => {
  const editor = new EditorPage(page);
  const links = editor.canvas.locator('.react-flow__edge');
  await linkedServers(editor);
  await page.keyboard.press('Control+a');
  await expect(editor.selected).toHaveCount(3);
  await expect(editor.properties).toContainText('5 éléments sélectionnés');
  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+v');
  await expect(editor.networkNodes).toHaveCount(6);
  await expect(links).toHaveCount(4);
  await page.keyboard.press('Control+z');
  await expect(editor.networkNodes).toHaveCount(3);
  await expect(links).toHaveCount(2);
  await page.keyboard.press('Control+y');
  await expect(editor.networkNodes).toHaveCount(6);
  // « Refaire » ne resélectionne pas les copies.
  await page.keyboard.press('Control+v');
  await expect(editor.networkNodes).toHaveCount(9);
  await page.keyboard.press('Control+d');
  await expect(editor.networkNodes).toHaveCount(12);
  await page.keyboard.press('Control+x');
  await expect(editor.networkNodes).toHaveCount(9);
  await page.keyboard.press('Control+s');
  await expect(editor.saveStatus).toHaveText('Enregistré');

  await editor.backButton.click();
  await createProject(page, 'Projet cible');
  await page.keyboard.press('Control+v');
  await expect(editor.networkNodes).toHaveCount(3);
  await expect(links).toHaveCount(2);
  expect(await editor.elementsOutsideCanvas()).toEqual([]);

  await editor.switchView('Fonctionnel');
  await page.keyboard.press('Control+v');
  await expect(page.getByRole('alert')).toContainText('autre vue');
  await expect(editor.networkNodes).toHaveCount(0);
});

for (const key of ['Shift', 'Control'] as const)
  test(`${key} + clic ajoute et retire un élément, puis la sélection se déplace ensemble`, async ({
    page,
  }) => {
    const editor = new EditorPage(page);
    await linkedServers(editor);
    await editor.node('A').click();
    await expect(editor.selected).toHaveCount(1);
    await editor.node('B').click({ modifiers: [key] });
    await editor.node('C').click({ modifiers: [key] });
    await expect(editor.selected).toHaveCount(3);
    await editor.node('B').click({ modifiers: [key] });
    await expect(editor.selected).toHaveCount(2);

    const before = await editor.nodePositions();
    const box = await editor.node('A').boundingBox();
    if (!box) throw new Error('Nœud absent');
    const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 20, start.y + 90, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => (await editor.nodePositions())['A']).not.toEqual(before['A']);
    const after = await editor.nodePositions();
    const delta = (name: string) => [
      (after[name]?.x ?? 0) - (before[name]?.x ?? 0),
      (after[name]?.y ?? 0) - (before[name]?.y ?? 0),
    ];
    expect(delta('C')).toEqual(delta('A'));
    expect(delta('B')).toEqual([0, 0]);
    await page.keyboard.press('Control+z');
    await expect.poll(() => editor.nodePositions()).toEqual(before);

    // Un simple clic ne garde que l'élément cliqué.
    await editor.node('C').click();
    await expect(editor.selected).toHaveCount(1);
  });

test('le cadre de sélection prend les éléments, qui se déplacent et se suppriment', async ({
  page,
}) => {
  const editor = new EditorPage(page);
  await linkedServers(editor);
  const a = await editor.node('A').boundingBox();
  const b = await editor.node('B').boundingBox();
  if (!a || !b) throw new Error('Nœuds absents');
  await page.keyboard.down('Shift');
  await page.mouse.move(Math.min(a.x, b.x) - 12, Math.min(a.y, b.y) - 30);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width + 8, Math.max(a.y, b.y) + b.height + 30, { steps: 8 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await expect(editor.selected).toHaveCount(2);

  // Les éléments pris dans le cadre restent cliquables.
  await editor.node('B').click({ modifiers: ['Control'] });
  await expect(editor.selected).toHaveCount(1);
  await editor.node('B').click({ modifiers: ['Control'] });
  await expect(editor.selected).toHaveCount(2);

  const before = await editor.nodePositions();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2 + 90, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await editor.nodePositions())['B']).not.toEqual(before['B']);
  expect((await editor.nodePositions())['C']).toEqual(before['C']);
  await page.keyboard.press('Control+z');
  await expect.poll(() => editor.nodePositions()).toEqual(before);

  await page.keyboard.press('Delete');
  await expect(editor.networkNodes).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(editor.networkNodes).toHaveCount(3);
});

test('aligne et répartit la sélection, chaque action en une étape', async ({ page }) => {
  const editor = new EditorPage(page);
  const names = ['A', 'B', 'C', 'D', 'E'];
  const xs = async () => {
    const positions = await editor.nodePositions();
    return names.map((name) => positions[name]?.x ?? Number.NaN);
  };
  // Décalages irréguliers, au clavier.
  for (const [index, name] of names.entries()) {
    await editor.addNode('Serveur', name);
    await editor.node(name).focus();
    for (let step = 0; step < index * index; step++) await page.keyboard.press('ArrowRight');
  }
  const before = await xs();
  const gaps = (values: number[]) => values.slice(1).map((x, i) => x - (values[i] ?? 0));
  expect(new Set(gaps(before)).size).toBeGreaterThan(1);

  await page.keyboard.press('Control+a');
  await editor.properties.getByRole('button', { name: 'Répartir horizontalement' }).click();
  await expect.poll(async () => new Set(gaps(await xs())).size).toBe(1);
  await page.keyboard.press('Control+z');
  await expect.poll(xs).toEqual(before);

  await editor.properties.getByRole('button', { name: 'Aligner à gauche' }).click();
  await expect.poll(async () => new Set(await xs())).toEqual(new Set([Math.min(...before)]));
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Control+z');
  await expect.poll(xs).toEqual(before);
});

test('centrer des éléments côte à côte ne cache aucun élément', async ({ page }) => {
  const editor = new EditorPage(page);
  for (const name of ['A', 'B', 'C']) await editor.addNode('Serveur', name);
  await editor.node('A').focus();
  await page.keyboard.press('Control+a');
  const action = (name: string) => editor.properties.getByRole('button', { name }).click();
  const overlaps = async () => {
    const all = Object.values(await editor.nodePositions());
    return all.some((a, i) =>
      all.slice(i + 1).some((b) => Math.abs(a.x - b.x) < 192 && Math.abs(a.y - b.y) < 64),
    );
  };
  await action('Centrer verticalement');
  await expect
    .poll(async () => new Set(Object.values(await editor.nodePositions()).map((p) => p.y)).size)
    .toBe(1);
  expect(await overlaps()).toBe(false);
  await action('Centrer horizontalement');
  await expect
    .poll(async () => new Set(Object.values(await editor.nodePositions()).map((p) => p.x)).size)
    .toBe(1);
  expect(await overlaps()).toBe(false);
});

test('les flèches déplacent la sélection, en une étape annulable', async ({ page }) => {
  const editor = new EditorPage(page);
  for (const name of ['A', 'B']) await editor.addNode('Serveur', name);
  const before = await editor.nodePositions();
  await editor.node('A').focus();
  await page.keyboard.press('Control+a');
  for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowRight');
  await expect
    .poll(async () => {
      const { A, B } = await editor.nodePositions();
      return [(A?.x ?? 0) - (before['A']?.x ?? 0), (B?.x ?? 0) - (before['B']?.x ?? 0)];
    })
    .toEqual([48, 48]);
  await editor.undoButton.click();
  await expect.poll(() => editor.nodePositions()).toEqual(before);
});

test('les lignes-guides s’affichent pendant le déplacement seulement', async ({ page }) => {
  const editor = new EditorPage(page);
  for (const name of ['A', 'B']) await editor.addNode('Serveur', name);
  const guides = editor.canvas.locator('.guides line');
  const box = await editor.node('B').boundingBox();
  if (!box) throw new Error('Nœud absent');
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const before = await editor.nodePositions();
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 120, start.y + 40, { steps: 5 });
  await expect(guides).toHaveCount(0);
  await page.mouse.move(start.x, start.y + 48, { steps: 5 });
  await expect(guides).toHaveCount(3);
  await page.mouse.up();
  await expect(guides).toHaveCount(0);
  const after = await editor.nodePositions();
  expect(after['B']?.x).toBe(before['A']?.x);
  expect(after['B']?.y).not.toBe(before['B']?.y);
});

test('dans un champ de texte, les raccourcis n’agissent que sur le texte', async ({ page }) => {
  const editor = new EditorPage(page);
  await editor.addNode('Serveur', 'API interne');
  await editor.labelField.press('Control+a');
  await editor.labelField.press('Delete');
  await expect(editor.labelField).toHaveValue('');
  await expect(editor.networkNodes).toHaveCount(1);
  await editor.labelField.pressSequentially('Web ?');
  await expect(editor.labelField).toHaveValue('Web ?');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('la fenêtre d’aide s’ouvre au clavier et à la souris, et reste accessible', async ({
  page,
}) => {
  const editor = new EditorPage(page);
  await editor.addNode('Serveur', 'API');
  await editor.node('API').click();
  const help = page.getByRole('dialog', { name: 'Raccourcis clavier' });
  await page.keyboard.press('?');
  await expect(help).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Delete');
  await page.keyboard.press('Escape');
  await expect(help).toHaveCount(0);
  await expect(editor.selected).toHaveCount(1);
  await page.getByRole('button', { name: 'Raccourcis clavier' }).click();
  await help.getByRole('button', { name: 'Fermer' }).click();
  await expect(help).toHaveCount(0);
});
