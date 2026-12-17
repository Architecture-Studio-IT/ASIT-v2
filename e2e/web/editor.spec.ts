import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Nom').fill('Schéma e2e');
  await page.getByRole('button', { name: 'Créer le projet' }).click();
});
test('ajout clavier et souris, déplacement, renommage et suppression réversibles', async ({
  page,
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(page.getByRole('region', { name: 'Palette' }).getByRole('button')).toHaveCount(12);
  await button('Serveur').press('Enter');
  await button('Pare-feu').click();
  const server = page.getByRole('group', { name: 'Serveur', exact: true });
  await expect(page.getByRole('group', { name: 'Pare-feu', exact: true })).toBeVisible();
  await expect(server).toBeVisible();
  const x = () => server.evaluate((el) => el.getBoundingClientRect().x);
  const start = await x();
  const box = await server.boundingBox();
  if (!box) throw Error('Serveur absent');
  await page.mouse.move(start + 40, box.y + 24);
  await page.mouse.down();
  await page.mouse.move(start + 136, box.y + 24, { steps: 10 });
  await page.mouse.up();
  await expect.poll(x).toBe(start + 96);
  await button('Annuler').click();
  await expect.poll(x).toBe(start);
  await button('Refaire').click();
  await expect.poll(x).toBe(start + 96);
  await server.click();
  await page.getByLabel('Libellé').fill('API interne');
  const api = page.getByText('API interne', { exact: true });
  await api.click();
  await page.keyboard.press('Delete');
  await expect(api).toHaveCount(0);
  await button('Annuler').click();
  await expect(api).toBeVisible();
});
test('dépôt depuis la palette et accessibilité', async ({ page }) => {
  await page
    .getByRole('button', { name: 'Serveur' })
    .dragTo(page.getByRole('region', { name: 'Canevas' }));
  await expect(page.getByLabel('Libellé')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
