import { expect, test } from '@playwright/test';
test('déplacer le point de départ d’un lien autour de la carte, le lien le suit', async ({
  page,
}) => {
  await page.goto('/');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.getByLabel('Nom').fill('Points de connexion');
  await button('Créer le projet').click();
  await button('Serveur').click();
  await button('Routeur').click();
  const server = page.getByRole('group', { name: 'Serveur', exact: true });
  const router = page.getByRole('group', { name: 'Routeur', exact: true });
  await server.locator('.source').dragTo(router.locator('.target'));
  const edge = page.locator('.react-flow__edge-path');
  await expect(edge).toHaveCount(1);
  const pathBefore = await edge.getAttribute('d');
  const source = server.locator('.source');
  await expect(source).toHaveClass(/react-flow__handle-bottom/);

  const card = await server.boundingBox();
  if (!card) throw Error('Serveur absent');
  await source.hover();
  await page.mouse.down();
  await page.mouse.move(card.x + card.width + 6, card.y + card.height / 2, { steps: 10 });
  await expect(page.locator('.anchor-ghost')).toBeVisible();
  await page.mouse.up();

  await expect(source).toHaveClass(/react-flow__handle-right/);
  const handle = await source.boundingBox();
  if (!handle) throw Error('Point de connexion absent');
  expect(handle.x + handle.width / 2).toBeCloseTo(card.x + card.width, 0);
  await expect(edge).toHaveCount(1);
  await expect.poll(() => edge.getAttribute('d')).not.toBe(pathBefore);

  await button('Annuler').click();
  await expect(source).toHaveClass(/react-flow__handle-bottom/);
});
