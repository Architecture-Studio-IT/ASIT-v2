import { expect, test } from '@playwright/test';
import { EditorPage, type FlowPosition } from '../pages/editor.page';
import { ProjectsPage } from '../pages/projects.page';

/** Carte d'un nœud dans l'éditeur (192 × 64). */
const CARD = { width: 192, height: 64 };
/** Critère d'acceptation MVP-014 : la disposition de l'exemple tient en moins de 3 secondes. */
const MAX_LAYOUT_MS = 3_000;

const overlappingPairs = (positions: Record<string, FlowPosition>): string[] => {
  const entries = Object.entries(positions);
  return entries.flatMap(([a, pa], index) =>
    entries
      .slice(index + 1)
      .filter(([, pb]) => Math.abs(pa.x - pb.x) < CARD.width && Math.abs(pa.y - pb.y) < CARD.height)
      .map(([b]) => `${a} / ${b}`),
  );
};

test.use({ screenshot: 'only-on-failure' });

test('dispose automatiquement le schéma d’exemple, recadre la vue, puis annule en une étape', async ({
  page,
}) => {
  const projects = new ProjectsPage(page);
  const editor = new EditorPage(page);
  await projects.goto();
  await projects.loadSample();
  await expect(editor.networkNodes.nth(13)).toBeVisible();
  await expect(editor.zones.first()).toBeVisible();
  const moved = editor.networkNodes.nth(0);
  const label = (await moved.getAttribute('aria-label')) ?? '';

  await test.step('Désordonner : poser un nœud sur un autre', async () => {
    const before = await editor.positionOf(moved);
    await moved.dragTo(editor.networkNodes.nth(1));
    await expect.poll(() => editor.positionOf(moved)).not.toEqual(before);
  });
  const disordered = await editor.nodePositions();

  await test.step('Zoomer : une partie du schéma sort du canevas', async () => {
    for (let click = 0; click < 4; click++) await editor.zoomInButton.click();
    await expect.poll(() => editor.elementsOutsideCanvas()).not.toEqual([]);
  });

  await test.step('Disposer : plus aucun chevauchement, en moins de 3 secondes', async () => {
    const started = Date.now();
    await editor.autoLayoutButton.click();
    await expect
      .poll(() => editor.positionOf(moved), { timeout: MAX_LAYOUT_MS })
      .not.toEqual(disordered[label]);
    expect(Date.now() - started).toBeLessThan(MAX_LAYOUT_MS);
    await expect(editor.autoLayoutButton).toBeEnabled();
    expect(overlappingPairs(await editor.nodePositions())).toEqual([]);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  await test.step('Recadrer : tous les nœuds et toutes les zones sont dans le canevas, zoom ≤ 100 %', async () => {
    await expect.poll(() => editor.elementsOutsideCanvas()).toEqual([]);
    expect(await editor.zoom()).toBeLessThanOrEqual(1);
  });

  await test.step('Annuler une fois : toutes les positions reviennent', async () => {
    await editor.undoButton.click();
    await expect.poll(() => editor.nodePositions()).toEqual(disordered);
  });
});
