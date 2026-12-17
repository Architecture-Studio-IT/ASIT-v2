import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('basculer en vue fonctionnelle, héberger une application et la retrouver sur son serveur', async ({
  page,
}) => {
  await page.goto('/');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const tab = (name: string) => page.getByRole('tab', { name, exact: true });
  const palette = page.getByRole('region', { name: 'Palette' });
  const properties = page.getByRole('region', { name: 'Propriétés' });
  await page.getByLabel('Nom').fill('Vue fonctionnelle');
  await button('Créer le projet').click();
  await expect(tab('Réseau')).toHaveAttribute('aria-selected', 'true');
  await button('Serveur').click();
  await page.getByLabel('Libellé').fill('srv-web');

  await tab('Fonctionnel').click();
  await expect(tab('Fonctionnel')).toHaveAttribute('aria-selected', 'true');
  await expect(tab('Réseau')).toHaveAttribute('aria-selected', 'false');
  for (const type of [
    'Application',
    'Intergiciel',
    'Base de données',
    'Service cloud',
    'Acteur externe',
  ])
    await expect(palette.getByRole('button', { name: type, exact: true })).toBeVisible();
  await expect(palette.getByRole('button', { name: 'Serveur', exact: true })).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'srv-web', exact: true })).toHaveCount(0);

  await button('Application').click();
  await page.getByLabel('Libellé').fill('Portail');
  await page.getByLabel('Hébergée sur').selectOption({ label: 'srv-web' });
  await button('Base de données').click();
  const application = page.getByRole('group', { name: 'Portail', exact: true });
  const database = page.getByRole('group', { name: 'Base de données', exact: true });
  await application.locator('.source').dragTo(database.locator('.target'));
  await expect(page.locator('.link-label').getByText('Sens manquant')).toBeVisible();
  await page.getByLabel('Protocole').fill('AMQP');
  await page.getByRole('combobox', { name: 'Style' }).selectOption('dashed');
  await page.getByRole('combobox', { name: 'Sens' }).selectOption('forward');
  await expect(page.getByText('Sens manquant')).toHaveCount(0);
  await expect(page.locator('.react-flow__edge-path')).toHaveCSS('stroke-dasharray', /5/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    button('Exporter en SVG').click(),
  ]);
  expect(download.suggestedFilename()).toContain('fonctionnel');
  const svg = await readFile(await download.path(), 'utf8');
  expect(svg).toContain('asynchrone');

  await tab('Réseau').click();
  await page.getByRole('group', { name: 'srv-web', exact: true }).click();
  await expect(properties.getByRole('list', { name: 'Héberge' })).toContainText('Portail');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
