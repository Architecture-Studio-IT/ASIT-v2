import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ProjectsPage } from '../pages/projects.page';

const projectList = (page: Page) => page.getByRole('region', { name: 'Mes projets' });

async function createProject(page: Page, name: string, author: string) {
  await page.getByLabel('Nom').fill(name);
  await page.getByLabel('Auteur').fill(author);
  await page.getByRole('button', { name: 'Créer le projet' }).click();
  await expect(page.getByRole('button', { name: 'Retour aux projets' })).toBeVisible();
}

test('créer, éditer, recharger, rouvrir puis supprimer un projet', async ({ page }) => {
  await page.goto('/');
  await expect(projectList(page).getByText('Aucun projet')).toBeVisible();
  await expect(page.getByRole('form', { name: 'Nouveau projet' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await createProject(page, 'Agence Lyon', 'Léa');
  const status = page.getByRole('status');
  await expect(status).toHaveText('Enregistré');
  await page.getByRole('button', { name: 'Serveur', exact: true }).press('Enter');
  await expect(page.getByRole('group', { name: 'Serveur', exact: true })).toBeVisible();
  await page.getByLabel('Titre').fill('SI agence de Lyon');
  await page.getByLabel('Version').fill('2.0');
  await page.getByLabel('Auteur').fill('Ada');
  await expect(status).toHaveText('Enregistré');

  await page.reload();
  await expect(projectList(page).getByText('Agence Lyon')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: 'Ouvrir « Agence Lyon »' }).click();
  await expect(page.getByRole('group', { name: 'Serveur', exact: true })).toBeVisible();
  await expect(page.getByLabel('Titre')).toHaveValue('SI agence de Lyon');
  await expect(page.getByLabel('Version')).toHaveValue('2.0');
  await expect(page.getByLabel('Auteur')).toHaveValue('Ada');

  await page.getByRole('button', { name: 'Retour aux projets' }).click();
  const remove = page.getByRole('button', { name: 'Supprimer « Agence Lyon »' });
  page.once('dialog', (dialog) => void dialog.dismiss());
  await remove.click();
  await expect(projectList(page).getByText('Agence Lyon')).toBeVisible();
  page.once('dialog', (dialog) => void dialog.accept());
  await remove.click();
  await expect(projectList(page).getByText('Aucun projet')).toBeVisible();
  await page.reload();
  await expect(projectList(page).getByText('Aucun projet')).toBeVisible();
});

test('une entrée illisible est signalée sans bloquer le projet sain', async ({ page }) => {
  await page.goto('/');
  await createProject(page, 'Sain', '');
  await page.getByRole('button', { name: 'Retour aux projets' }).click();
  await expect(projectList(page).getByText('Sain')).toBeVisible();
  await page.evaluate(() => {
    const index = JSON.parse(localStorage.getItem('asit.projects.index') ?? '[]') as unknown[];
    index.push({ id: 'casse', name: 'Cassé', updatedAt: '2026-12-01T10:00:00.000Z' });
    localStorage.setItem('asit.projects.index', JSON.stringify(index));
    localStorage.setItem('asit.project.casse', '{ pas du JSON');
  });
  await page.reload();

  await expect(page.getByRole('alert')).toContainText('illisible');
  await expect(page.getByRole('button', { name: 'Ouvrir « Cassé »' })).toBeDisabled();
  await page.getByRole('button', { name: 'Ouvrir « Sain »' }).click();
  await expect(page.getByRole('button', { name: 'Retour aux projets' })).toBeVisible();
  await expect(page.getByLabel('Titre')).toHaveValue('Sain');
});

test('un projet d’une version future invite à mettre ASIT à jour et reste intact', async ({
  page,
}) => {
  const projects = new ProjectsPage(page);
  await projects.goto();
  const raw = await projects.seedFutureProject('Futur');
  await projects.expectFutureProjectRefused('Futur', raw);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
