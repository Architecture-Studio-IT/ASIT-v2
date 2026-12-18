import { expect, type Download, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

export type ExportFormat = 'SVG' | 'PNG';
export type DiagramView = 'Réseau' | 'Fonctionnel';
export interface FlowPosition {
  readonly x: number;
  readonly y: number;
}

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
  readonly autoLayoutButton: Locator;
  readonly undoButton: Locator;

  constructor(readonly page: Page) {
    this.palette = page.getByRole('region', { name: 'Palette' });
    this.canvas = page.getByRole('region', { name: 'Canevas' });
    this.properties = page.getByRole('region', { name: 'Propriétés' });
    this.networkNodes = this.canvas.locator('.react-flow__node-card');
    this.saveStatus = page.getByRole('status');
    this.labelField = page.getByLabel('Libellé');
    this.hostedOnField = page.getByLabel('Hébergée sur');
    this.backButton = page.getByRole('button', { name: 'Retour aux projets' });
    this.autoLayoutButton = page.getByRole('button', { name: 'Disposer automatiquement' });
    this.undoButton = page.getByRole('button', { name: 'Annuler', exact: true });
  }

  node(label: string): Locator {
    return this.page.getByRole('group', { name: label, exact: true });
  }

  viewTab(view: DiagramView): Locator {
    return this.page.getByRole('tab', { name: view, exact: true });
  }

  /** Coin supérieur gauche d'un nœud dans le repère du schéma (indépendant du zoom et du défilement). */
  async positionOf(node: Locator): Promise<FlowPosition> {
    return node.evaluate((element) => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
      return { x: matrix.m41, y: matrix.m42 };
    });
  }

  /** Positions de tous les nœuds du schéma affiché, par libellé. */
  async nodePositions(): Promise<Record<string, FlowPosition>> {
    const entries = await Promise.all(
      (await this.networkNodes.all()).map(
        async (node) =>
          [await node.getAttribute('aria-label'), await this.positionOf(node)] as const,
      ),
    );
    return Object.fromEntries(entries.map(([label, position]) => [label ?? '', position]));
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
