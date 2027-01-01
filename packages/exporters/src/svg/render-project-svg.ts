import {
  linkPath,
  NODE_SIZE,
  type DiagramLink,
  type DiagramNode,
  type DiagramView,
  type Project,
  type ProjectMeta,
  type Rect,
  type Zone,
} from '@asit/domain';
import { ZONE_STROKES } from '@asit/design-tokens';
import { escapeXml } from './escape';
import { CARTOUCHE_LABELS, NODE_TYPE_LABELS, VIEW_LABELS } from './labels.fr';
import { collectLegendEntries, renderLegend } from './legend';
import {
  ARROW_MARKER_DEFS,
  FONT_FAMILY,
  INK,
  MUTED_INK,
  PAPER,
  estimateTextWidth,
  fitLabel,
  linkTrace,
  nodeSymbol,
  num,
  zoneRect,
  type SvgBlock,
} from './svg-primitives';

const MARGIN = 40;
const FOOTER_GAP = 32;

const unionOf = (rects: readonly Rect[]): Rect | null => {
  const [first, ...rest] = rects;
  if (first === undefined) return null;
  let left = first.x;
  let top = first.y;
  let right = first.x + first.width;
  let bottom = first.y + first.height;
  for (const rect of rest) {
    left = Math.min(left, rect.x);
    top = Math.min(top, rect.y);
    right = Math.max(right, rect.x + rect.width);
    bottom = Math.max(bottom, rect.y + rect.height);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
};

const nodeBox = ({ position }: DiagramNode): Rect => ({
  x: position.x - NODE_SIZE.width / 2,
  y: position.y - NODE_SIZE.height / 2,
  ...NODE_SIZE,
});

const renderZone = (zone: Zone): string => {
  const { x, y, width } = zone.rect;
  const inset = Math.max(12, ZONE_STROKES[zone.kind].radius / 2 + 4);
  const corner = [zone.vlanId === undefined ? '' : `VLAN ${zone.vlanId}`, zone.cidr ?? '']
    .filter((part) => part !== '')
    .join(' · ');
  const cornerText =
    corner === ''
      ? ''
      : `<text x="${num(x + width - inset)}" y="${num(y + 20)}" text-anchor="end" ` +
        `font-size="11" fill="${MUTED_INK}">${escapeXml(corner)}</text>`;
  return (
    `<g class="zone zone-${zone.kind}">` +
    zoneRect(zone.kind, x, y, width, zone.rect.height) +
    `<text x="${num(x + inset)}" y="${num(y + 20)}" font-size="13" font-weight="600" ` +
    `fill="${INK}">${escapeXml(zone.label)}</text>${cornerText}</g>`
  );
};

const linkLabel = ({ protocol, port }: DiagramLink): string =>
  [protocol?.trim() ?? '', port === undefined ? '' : String(port)]
    .filter((part) => part !== '')
    .join(':');

interface RenderedLink {
  readonly trace: string;
  /** Dessinée par-dessus les cartes : entre deux cartes proches, elle serait en partie cachée. */
  readonly label: string;
  /** Encombrement du tracé et de l'étiquette : un lien peut dépasser des cartes. */
  readonly box: Rect;
}

const LABEL_FONT = 13;
const LABEL_HEIGHT = 26;

const renderLink = (
  link: DiagramLink,
  nodesById: ReadonlyMap<string, DiagramNode>,
): RenderedLink | null => {
  const from = nodesById.get(link.from);
  const to = nodesById.get(link.to);
  if (from === undefined || to === undefined || from === to) return null;
  const { path, label: center, points } = linkPath(link, from, to);
  const trace = linkTrace(link.style, link.direction, path);
  const corners: Rect[] = points.map(({ x, y }) => ({ x, y, width: 0, height: 0 }));
  const id = escapeXml(link.id);
  const text = linkLabel(link);
  let labelText = '';
  if (text !== '') {
    const width = estimateTextWidth(text, LABEL_FONT) + 16;
    const box = {
      x: center.x - width / 2,
      y: center.y - LABEL_HEIGHT / 2,
      width,
      height: LABEL_HEIGHT,
    };
    corners.push(box);
    labelText =
      `<rect x="${num(box.x)}" y="${num(box.y)}" width="${num(width)}" height="${LABEL_HEIGHT}" ` +
      `rx="5" fill="${PAPER}" stroke="${MUTED_INK}"/>` +
      `<text x="${num(center.x)}" y="${num(center.y + 4.5)}" text-anchor="middle" ` +
      `font-size="${LABEL_FONT}" font-weight="500" fill="${INK}">${escapeXml(text)}</text>`;
  }
  return {
    trace: `<g class="link" data-link="${id}">${trace}</g>`,
    label: labelText && `<g class="link-label" data-link="${id}">${labelText}</g>`,
    box: unionOf(corners) ?? nodeBox(from),
  };
};

const CARD_PADDING = 10;
const CARD_SYMBOL = 36;

/** Carte d'un nœud, aux dimensions de l'éditeur : symbole à gauche, libellé puis type à droite. */
const renderNode = (node: DiagramNode): string => {
  const { x, y, width, height } = nodeBox(node);
  const textX = x + CARD_PADDING + CARD_SYMBOL + CARD_PADDING;
  const label = fitLabel(node.label, x + width - CARD_PADDING - textX);
  const top = label.lines.length === 1 ? y + 29 : y + 22;
  return (
    `<g class="node node-${node.type}"><title>${escapeXml(node.label)}</title>` +
    `<rect x="${num(x)}" y="${num(y)}" width="${width}" height="${height}" rx="8" ` +
    `fill="${PAPER}" stroke="${MUTED_INK}"/>` +
    nodeSymbol(node.type, x + CARD_PADDING, y + (height - CARD_SYMBOL) / 2, CARD_SYMBOL) +
    label.lines
      .map(
        (line, index) =>
          `<text x="${num(textX)}" y="${num(top + index * 13)}" font-size="${label.fontSize}" ` +
          `font-weight="600" fill="${INK}">${escapeXml(line)}</text>`,
      )
      .join('') +
    `<text x="${num(textX)}" y="${num(top + label.lines.length * 13 + 4)}" font-size="11" ` +
    `fill="${MUTED_INK}">${escapeXml(NODE_TYPE_LABELS[node.type])}</text></g>`
  );
};

const CARTOUCHE_PADDING = 12;
const CARTOUCHE_ROW = 22;
const CARTOUCHE_LABEL_WIDTH = 64;
const CARTOUCHE_FONT = 12;

/** Cartouche (NORMES_ET_DESIGNER §3.3) : titre, vue, version, date et auteur. */
const renderCartouche = (meta: ProjectMeta, view: DiagramView): SvgBlock => {
  const rows: readonly (readonly [string, string])[] = [
    [CARTOUCHE_LABELS.title, meta.title],
    [CARTOUCHE_LABELS.view, VIEW_LABELS[view]],
    [CARTOUCHE_LABELS.version, meta.version],
    [CARTOUCHE_LABELS.date, meta.date],
    [CARTOUCHE_LABELS.author, meta.author],
  ];
  const valueX = CARTOUCHE_PADDING + CARTOUCHE_LABEL_WIDTH;
  const width = Math.max(
    260,
    ...rows.map(
      ([, value]) => valueX + estimateTextWidth(value, CARTOUCHE_FONT) + CARTOUCHE_PADDING,
    ),
  );
  const height = rows.length * CARTOUCHE_ROW;
  const cells = rows.map(([label, value], index) => {
    const top = index * CARTOUCHE_ROW;
    const baseline = top + CARTOUCHE_ROW / 2 + 4;
    const separator =
      index === 0
        ? ''
        : `<line x1="0" y1="${top}" x2="${num(width)}" y2="${top}" stroke="${INK}" stroke-width="0.5"/>`;
    return (
      separator +
      `<text x="${CARTOUCHE_PADDING}" y="${baseline}" font-size="${CARTOUCHE_FONT}" ` +
      `fill="${MUTED_INK}">${escapeXml(label)}</text>` +
      `<text x="${valueX}" y="${baseline}" font-size="${CARTOUCHE_FONT}" font-weight="600" ` +
      `fill="${INK}">${escapeXml(value)}</text>`
    );
  });
  const frame =
    `<rect width="${num(width)}" height="${height}" fill="${PAPER}" ` +
    `stroke="${INK}" stroke-width="1.5"/>`;
  return { markup: frame + cells.join(''), width, height };
};

const placed = (className: string, block: SvgBlock, x: number, y: number): string =>
  `<g class="${className}" transform="translate(${num(x)} ${num(y)})">${block.markup}</g>`;

const byAreaDescending = (a: Zone, b: Zone): number =>
  b.rect.width * b.rect.height - a.rect.width * a.rect.height;

/**
 * Rend une vue du projet en SVG autonome, depuis le modèle seul (DEC-0013). Fonction pure et déterministe :
 * zones (les plus grandes dessous), liens, nœuds, puis légende en bas à gauche et cartouche en bas à droite.
 */
export const renderProjectSvg = (project: Project, view: DiagramView): string => {
  const diagram = project[view];
  const nodesById = new Map(diagram.nodes.map((node) => [node.id, node] as const));
  const links = diagram.links
    .map((link) => renderLink(link, nodesById))
    .filter((link) => link !== null);
  const content = unionOf([
    ...diagram.zones.map((zone) => zone.rect),
    ...diagram.nodes.map(nodeBox),
    ...links.map(({ box }) => box),
  ]);
  const bounds = content ?? { x: 0, y: 0, width: 0, height: 0 };
  const legend = renderLegend(collectLegendEntries(diagram));
  const cartouche = renderCartouche(project.meta, view);

  const innerWidth = Math.max(bounds.width, legend.width + FOOTER_GAP + cartouche.width);
  const footerTop = bounds.y + bounds.height + (content === null ? 0 : FOOTER_GAP);
  const footerHeight = Math.max(legend.height, cartouche.height);
  const left = bounds.x - MARGIN;
  const top = bounds.y - MARGIN;
  const width = innerWidth + MARGIN * 2;
  const height = footerTop + footerHeight + MARGIN - top;
  const title = `${project.meta.title} — ${VIEW_LABELS[view]}`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${num(width)}" height="${num(height)}" ` +
      `viewBox="${num(left)} ${num(top)} ${num(width)} ${num(height)}" font-family="${FONT_FAMILY}">`,
    `<title>${escapeXml(title)}</title>`,
    ARROW_MARKER_DEFS,
    `<rect x="${num(left)}" y="${num(top)}" width="${num(width)}" height="${num(height)}" fill="${PAPER}"/>`,
    ...diagram.zones.toSorted(byAreaDescending).map(renderZone),
    ...links.map(({ trace }) => trace),
    ...diagram.nodes.map(renderNode),
    ...links.map(({ label }) => label).filter((label) => label !== ''),
    placed('legend', legend, bounds.x, footerTop),
    placed(
      'cartouche',
      cartouche,
      bounds.x + innerWidth - cartouche.width,
      footerTop + footerHeight - cartouche.height,
    ),
    '</svg>',
    '',
  ].join('\n');
};
