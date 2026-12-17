import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Download, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Crée « Réseau Norvane » en version 1.2 avec un serveur, puis attend son enregistrement. */
async function openNorvane(page: Page) {
  await page.goto('/');
  await page.getByLabel('Nom').fill('Réseau Norvane');
  await page.getByLabel('Auteur').fill('A. Martin');
  await page.getByRole('button', { name: 'Créer le projet' }).click();
  await page.getByRole('button', { name: 'Serveur', exact: true }).press('Enter');
  await page.getByLabel('Version').fill('1.2');
  await expect(page.getByRole('status')).toHaveText('Enregistré');
}

async function exportAs(page: Page, label: string): Promise<{ download: Download; bytes: Buffer }> {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: label }).click(),
  ]);
  return { download, bytes: await readFile(await download.path()) };
}

test('exporte la vue réseau en SVG avec cartouche et légende', async ({ page }) => {
  await openNorvane(page);
  const { download, bytes } = await exportAs(page, 'Exporter en SVG');
  expect(download.suggestedFilename()).toBe('reseau-norvane-reseau-v1.2.svg');
  const svg = bytes.toString('utf8');
  expect(svg.startsWith('<svg')).toBe(true);
  for (const text of ['Réseau Norvane', '1.2', 'A. Martin', 'Légende', 'Serveur']) {
    expect(svg).toContain(text);
  }
  expect(svg).toMatch(/>\d{4}-\d{2}-\d{2}</);
  await expect(
    page.getByText('Schéma exporté : reseau-norvane-reseau-v1.2.svg', { exact: true }),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('exporte la vue réseau en PNG valide', async ({ page }) => {
  await openNorvane(page);
  const { download, bytes } = await exportAs(page, 'Exporter en PNG');
  expect(download.suggestedFilename()).toBe('reseau-norvane-reseau-v1.2.png');
  expect([...bytes.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
  // En-tête IHDR : largeur puis hauteur sur 4 octets big-endian.
  expect(bytes.readUInt32BE(16)).toBeGreaterThan(0);
  expect(bytes.readUInt32BE(20)).toBeGreaterThan(0);
});

test('un échec de rastérisation est signalé sans téléchargement', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = function (callback: BlobCallback) {
      callback(null);
    };
  });
  await openNorvane(page);
  let downloads = 0;
  page.on('download', () => (downloads += 1));
  await page.getByRole('button', { name: 'Exporter en PNG' }).click();
  await expect(page.getByRole('alert')).toHaveText(
    'L’image PNG n’a pas pu être générée. Réessayez ou exportez en SVG.',
  );
  expect(downloads).toBe(0);

  // L'application reste utilisable : l'édition et l'export SVG fonctionnent toujours.
  await page.getByRole('button', { name: 'Pare-feu', exact: true }).press('Enter');
  await expect(page.getByRole('group', { name: 'Pare-feu', exact: true })).toBeVisible();
  const { download } = await exportAs(page, 'Exporter en SVG');
  expect(download.suggestedFilename()).toBe('reseau-norvane-reseau-v1.2.svg');
  await expect(page.getByRole('alert')).toHaveCount(0);
});
