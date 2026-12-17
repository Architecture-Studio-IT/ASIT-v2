import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { AppShellPage } from '../pages/app-shell.page';

test('la coquille affiche le titre, la version web et l’écran des projets', async ({ page }) => {
  await page.goto('/');
  const shell = new AppShellPage(page);
  await expect(shell.heading).toHaveText('ASIT — Architect Studio IT');
  await expect(shell.platform('Version web')).toBeVisible();
  await expect(shell.main).toHaveAttribute('data-screen', 'projects');
});

test('la coquille ne présente aucune violation d’accessibilité détectable', async ({ page }) => {
  await page.goto('/');
  await expect(new AppShellPage(page).heading).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});
