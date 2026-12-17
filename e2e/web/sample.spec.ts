import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('charger le projet d’exemple ouvre l’éditeur sur un schéma réseau complet', async ({
  page,
}) => {
  await page.goto('/');
  const loadSample = page.getByRole('button', { name: 'Charger le projet d’exemple' });
  await loadSample.click();

  await expect(page.getByRole('button', { name: 'Retour aux projets' })).toBeVisible();
  await expect(page.getByLabel('Titre')).toHaveValue("Système d'information — site siège");
  const canvas = page.getByRole('region', { name: 'Canevas' });
  const cards = canvas.locator('.react-flow__node-card');
  await expect(cards).toHaveCount(14);
  for (const card of await cards.all()) await expect(card).toBeInViewport();
  for (const zone of ['Siège', 'DMZ', 'VLAN 10 Serveurs', 'VLAN 20 Postes', 'Cloud public']) {
    await expect(page.getByRole('group', { name: zone, exact: true })).toBeVisible();
  }
  await expect(canvas.getByText('SQL:5432').first()).toBeVisible();
  await expect(canvas.getByText('IPsec:4500')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole('button', { name: 'Retour aux projets' }).click();
  const list = page.getByRole('region', { name: 'Mes projets' });
  await expect(list.getByText('Groupe Norvane')).toHaveCount(1);

  await loadSample.click();
  await expect(page.getByRole('button', { name: 'Retour aux projets' })).toBeVisible();
  await page.getByRole('button', { name: 'Retour aux projets' }).click();
  await expect(list.getByText('Groupe Norvane')).toHaveCount(2);
});
