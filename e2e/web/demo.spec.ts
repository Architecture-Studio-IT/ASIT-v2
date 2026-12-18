import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { EditorPage } from '../pages/editor.page';
import { ProjectsPage } from '../pages/projects.page';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const SAMPLE_PROJECT = 'Groupe Norvane';
const ADDED_FIREWALL = 'Pare-feu DMZ';

const axeViolations = async (page: Page) => (await new AxeBuilder({ page }).analyze()).violations;

// Une capture est jointe au rapport si une étape échoue ; le parcours doit tenir en 60 s.
test.use({ screenshot: 'only-on-failure' });

test('parcours de démo : exemple, édition, vue fonctionnelle, réouverture et export', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const projects = new ProjectsPage(page);
  const editor = new EditorPage(page);

  await test.step('1. Ouvrir l’application : la liste des projets est vide', async () => {
    await projects.goto();
    await expect(projects.emptyMessage).toBeVisible();
  });

  await test.step('2. Charger le projet d’exemple : le schéma réseau est complet', async () => {
    await projects.loadSample();
    await expect(editor.viewTab('Réseau')).toHaveAttribute('aria-selected', 'true');
    await expect(editor.networkNodes.nth(13)).toBeVisible();
    expect(await editor.networkNodes.count()).toBeGreaterThanOrEqual(14);
  });

  await test.step('3. Modifier le schéma réseau : ajouter et renommer un pare-feu', async () => {
    await editor.addNode('Pare-feu', ADDED_FIREWALL);
    await expect(editor.saveStatus).toHaveText('Enregistré');
  });

  await test.step('4. Vue fonctionnelle : l’ERP est hébergé sur un serveur', async () => {
    await editor.switchView('Fonctionnel');
    await editor.node('ERP').click();
    await expect(editor.hostedOnField.locator('option:checked')).toHaveText(
      'Serveur d’applications 1',
    );
    await editor.switchView('Réseau');
  });

  await test.step('5. Recharger puis rouvrir : la modification est conservée', async () => {
    await page.reload();
    await expect(projects.project(SAMPLE_PROJECT)).toBeVisible();
    await projects.open(SAMPLE_PROJECT);
    await expect(editor.node(ADDED_FIREWALL)).toBeVisible();
  });

  await test.step('6. Exporter en SVG puis en PNG', async () => {
    const svg = (await editor.export('SVG')).bytes.toString('utf8');
    expect(svg.startsWith('<svg')).toBe(true);
    for (const text of ['class="cartouche"', 'class="legend"', 'Légende', ADDED_FIREWALL])
      expect(svg).toContain(text);
    expect(svg).toMatch(/>\d{4}-\d{2}-\d{2}</); // date du cartouche

    const png = (await editor.export('PNG')).bytes;
    expect([...png.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
  });

  await test.step('7. Accessibilité de l’éditeur puis de la liste (axe)', async () => {
    expect(await axeViolations(page)).toEqual([]);
    await editor.backButton.click();
    await expect(projects.project(SAMPLE_PROJECT)).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });
});
