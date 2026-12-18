import { expect, type Download, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

export type ExportFormat = 'SVG' | 'PNG';
export type DiagramView = 'Réseau' | 'Fonctionnel';

/** Page object de l'éditeur : palette, canevas, onglets de vue, propriétés et export. */
export class EditorPage {
  readonly palette: Locator;
  readonly canvas: Locator;
  readonly properties: Locator;
  readonly networkNodes: Locator;
  readonly saveStatus: Locator;
  readonly labelField: Locator;
  readonly hostedOnField: Locator;
  readonly backButton: Locator;

  constructor(readonly page: Page) {
    this.palette = page.getByRole('region', { name: 'Palette' });
    this.canvas = page.getByRole('region', { name: 'Canevas' });
    this.properties = page.getByRole('region', { name: 'Propriétés' });
    this.networkNodes = this.canvas.locator('.react-flow__node-card');
    this.saveStatus = page.getByRole('status');
    this.labelField = page.getByLabel('Libellé');
    this.hostedOnField = page.getByLabel('Hébergée sur');
    this.backButton = page.getByRole('button', { name: 'Retour aux projets' });
  }

  node(label: string): Locator {
    return this.page.getByRole('group', { name: label, exact: true });
  }

  viewTab(view: DiagramView): Locator {
    return this.page.getByRole('tab', { name: view, exact: true });
  }

  /** Ajoute un élément depuis la palette puis le renomme (il est sélectionné à l'ajout). */
  async addNode(type: string, label: string): Promise<void> {
    await this.palette.getByRole('button', { name: type, exact: true }).click();
    await this.labelField.fill(label);
    await expect(this.node(label)).toBeVisible();
  }

  async switchView(view: DiagramView): Promise<void> {
    await this.viewTab(view).click();
    await expect(this.viewTab(view)).toHaveAttribute('aria-selected', 'true');
  }

  async export(format: ExportFormat): Promise<{ download: Download; bytes: Buffer }> {
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.page.getByRole('button', { name: `Exporter en ${format}` }).click(),
    ]);
    return { download, bytes: await readFile(await download.path()) };
  }
}
