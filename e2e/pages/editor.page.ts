import { expect, type Download, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

export type ExportFormat = 'SVG' | 'PNG';
export type DiagramView = 'Réseau' | 'Fonctionnel';
export interface FlowPosition {
  readonly x: number;
  readonly y: number;
}

export interface LinkTrace {
  readonly path: string;
  readonly label: readonly number[];
}
const byPath = (a: LinkTrace, b: LinkTrace) => a.path.localeCompare(b.path);

/** Page object de l'éditeur : palette, canevas, onglets de vue, propriétés et export. */
export class EditorPage {
  readonly palette: Locator;
  readonly canvas: Locator;
  readonly properties: Locator;
  readonly networkNodes: Locator;
  readonly zones: Locator;
  readonly saveStatus: Locator;
  readonly labelField: Locator;
  readonly hostedOnField: Locator;
  readonly backButton: Locator;
  readonly autoLayoutButton: Locator;
  readonly undoButton: Locator;
  readonly zoomInButton: Locator;

  constructor(readonly page: Page) {
    this.palette = page.getByRole('region', { name: 'Palette' });
    this.canvas = page.getByRole('region', { name: 'Canevas' });
    this.properties = page.getByRole('region', { name: 'Propriétés' });
    this.networkNodes = this.canvas.locator('.react-flow__node-card');
    this.zones = this.canvas.locator('.react-flow__node-zone');
    this.saveStatus = page.getByRole('status');
    this.labelField = page.getByLabel('Libellé');
    this.hostedOnField = page.getByLabel('Hébergée sur');
    this.backButton = page.getByRole('button', { name: 'Retour aux projets' });
    this.autoLayoutButton = page.getByRole('button', { name: 'Disposer automatiquement' });
    this.undoButton = page.getByRole('button', { name: 'Annuler', exact: true });
    this.zoomInButton = page.getByRole('button', { name: 'Zoom avant' });
  }

  node(label: string): Locator {
    return this.page.getByRole('group', { name: label, exact: true });
  }

  /** Éléments du schéma (nœuds et zones) actuellement sélectionnés. */
  get selected(): Locator {
    return this.canvas.locator('.react-flow__node.selected');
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

  /** Facteur de zoom du canevas (1 = 100 %). */
  async zoom(): Promise<number> {
    return this.canvas.locator('.react-flow__viewport').evaluate((element) => {
      return new DOMMatrixReadOnly(getComputedStyle(element).transform).a;
    });
  }

  /** Nœuds et zones dont la boîte à l'écran déborde de la région « Canevas ». */
  async elementsOutsideCanvas(): Promise<string[]> {
    const canvas = await this.canvas.boundingBox();
    if (!canvas) throw new Error('Canevas non affiché');
    const boxes = await this.canvas
      .locator('.react-flow__node-card, .react-flow__node-zone')
      .evaluateAll((elements) =>
        elements.map((element, index) => {
          const { left, top, right, bottom } = element.getBoundingClientRect();
          const name = element.getAttribute('aria-label') ?? `${element.className} #${index}`;
          return { name, left, top, right, bottom };
        }),
      );
    // Tolérance d'un pixel pour les arrondis du zoom.
    return boxes
      .filter(
        (box) =>
          box.left < canvas.x - 1 ||
          box.top < canvas.y - 1 ||
          box.right > canvas.x + canvas.width + 1 ||
          box.bottom > canvas.y + canvas.height + 1,
      )
      .map((box) => box.name);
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

  private source(label: string): Locator {
    return this.node(label).locator('.react-flow__handle.source');
  }

  /** Ajoute « A » et « B », reliés par un flux HTTPS. */
  async linkedPair(): Promise<void> {
    await this.addNode('Serveur', 'A');
    await this.addNode('Routeur', 'B');
    await this.source('A').dragTo(this.node('B').locator('.react-flow__handle.target'));
    await this.page.getByLabel('Protocole').fill('HTTPS');
  }

  /** Fait glisser le point de départ d'un élément au milieu de son bord droit. */
  async moveSourceToRight(label: string): Promise<void> {
    const card = await this.node(label).boundingBox();
    if (!card) throw new Error('Carte absente');
    await this.source(label).hover();
    await this.page.mouse.down();
    await this.page.mouse.move(card.x + card.width + 6, card.y + card.height / 2, { steps: 10 });
    await this.page.mouse.up();
    await expect(this.source(label)).toHaveClass(/react-flow__handle-right/);
  }

  get waypoints(): Locator {
    return this.canvas.getByRole('button', { name: /^Point de passage/ });
  }

  /** Fait glisser un élément de la page (étiquette de lien, poignée) de `dx`, `dy` pixels. */
  async dragBy(target: Locator, dx: number, dy: number): Promise<void> {
    const box = await target.boundingBox();
    if (!box) throw new Error('Élément à glisser absent');
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await this.page.mouse.move(x, y);
    await this.page.mouse.down();
    await this.page.mouse.move(x + dx, y + dy, { steps: 8 });
    await this.page.mouse.up();
  }

  /** Abscisses extrêmes du tracé de l'unique lien, dans le repère du schéma. */
  async linkSpan(): Promise<readonly [number, number]> {
    const [link] = await this.editorLinks();
    const xs = [...(link?.path ?? '').matchAll(/(-?[\d.]+) -?[\d.]+/g)].map(([, x]) => Number(x));
    return [Math.min(...xs), Math.max(...xs)];
  }

  /** « A » et « B » reliés, avec un lien sélectionné détourné par un point à droite des cartes. */
  async detouredPair(): Promise<void> {
    await this.linkedPair();
    await this.detour();
  }

  /** Glisse l'étiquette du lien sélectionné de 176 px à droite et vérifie le tracé obtenu. */
  async detour(): Promise<void> {
    const card = await this.node('A').boundingBox();
    // Dans une fenêtre masquée, le lien s'affiche avec retard.
    await expect(this.canvas.locator('.react-flow__edge-path')).toHaveCount(1);
    const [left] = await this.linkSpan();
    await this.dragBy(this.canvas.locator('.link-label > span'), 176, 0);
    await expect(this.waypoints).toHaveCount(1);
    await expect.poll(() => this.linkSpan()).toEqual([left, left + 176]);
    // La vue n'a pas bougé : c'est bien le lien qui a été glissé.
    expect(await this.node('A').boundingBox()).toEqual(card);
  }

  /** Sélectionne l'unique lien du schéma par son étiquette. */
  async selectLink(): Promise<void> {
    await this.canvas.locator('.link-label > span').click();
  }

  /** Tracé et centre de l'étiquette de chaque lien, tels qu'affichés par l'éditeur. */
  async editorLinks(): Promise<LinkTrace[]> {
    const links = await this.canvas.locator('.react-flow__edge').evaluateAll((edges) =>
      edges.map((edge) => {
        const label = edge.querySelector('foreignObject');
        const value = (name: string) => Number(label?.getAttribute(name));
        return {
          path: edge.querySelector('.react-flow__edge-path')?.getAttribute('d') ?? '',
          label: [value('x') + value('width') / 2, value('y') + value('height') / 2],
        };
      }),
    );
    return links.sort(byPath);
  }

  /** Les mêmes informations, relues dans un fichier SVG exporté. */
  async exportedLinks(svg: string): Promise<LinkTrace[]> {
    const links = await this.page.evaluate((source) => {
      const document = new DOMParser().parseFromString(source, 'image/svg+xml');
      return [...document.querySelectorAll('g.link')].map((link) => {
        const id = link.getAttribute('data-link') ?? '';
        const label = document.querySelector(`g.link-label[data-link="${id}"] rect`);
        const value = (name: string) => Number(label?.getAttribute(name));
        return {
          path: link.querySelector('path')?.getAttribute('d') ?? '',
          label: [value('x') + value('width') / 2, value('y') + value('height') / 2],
        };
      });
    }, svg);
    return links.sort(byPath);
  }

  async export(format: ExportFormat): Promise<{ download: Download; bytes: Buffer }> {
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.page.getByRole('button', { name: `Exporter en ${format}` }).click(),
    ]);
    return { download, bytes: await readFile(await download.path()) };
  }
}
