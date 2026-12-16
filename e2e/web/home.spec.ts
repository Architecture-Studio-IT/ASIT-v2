import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { HomePage } from '../pages/home.page';

test('la page d’accueil s’affiche', async ({ page }) => {
  await page.goto('/');
  const home = new HomePage(page);
  await expect(home.heading).toHaveText('ASIT — Architect Studio IT');
  await expect(page.getByText('Version web')).toBeVisible();
  await expect(home.status).toHaveText('Visite n° 1 sur cet appareil');
});

test('le compteur de visites survit au rechargement', async ({ page }) => {
  await page.goto('/');
  const home = new HomePage(page);
  await expect(home.status).toHaveText('Visite n° 1 sur cet appareil');
  await page.reload();
  await expect(home.status).toHaveText('Visite n° 2 sur cet appareil');
});

test('la page d’accueil ne présente aucune violation d’accessibilité détectable', async ({
  page,
}) => {
  await page.goto('/');
  await expect(new HomePage(page).status).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});
