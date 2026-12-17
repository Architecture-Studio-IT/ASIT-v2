import {
  LINK_DIRECTIONS,
  LINK_STYLES,
  NODE_TYPES,
  ZONE_KINDS,
  type Diagram,
  type LinkDirection,
  type LinkStyle,
  type NodeType,
  type ZoneKind,
} from '@asit/domain';
import { escapeXml } from './escape';
import {
  LEGEND_HEADINGS,
  LINK_DIRECTION_LABELS,
  LINK_STYLE_LABELS,
  NODE_TYPE_LABELS,
  NOTATION_NOTICE,
  ZONE_KIND_LABELS,
} from './labels.fr';
import {
  INK,
  MUTED_INK,
  PAPER,
  estimateTextWidth,
  linkLine,
  nodeSymbol,
  num,
  zoneRect,
  type SvgBlock,
} from './svg-primitives';

/** Ce que la légende doit expliquer : uniquement ce qui est présent dans le schéma, dans l'ordre du vocabulaire. */
export interface LegendEntries {
  readonly nodeTypes: readonly NodeType[];
  readonly zoneKinds: readonly ZoneKind[];
  readonly linkStyles: readonly LinkStyle[];
  readonly linkDirections: readonly LinkDirection[];
}

const presentIn = <T>(vocabulary: readonly T[], used: readonly T[]): readonly T[] => {
  const usedSet = new Set(used);
  return vocabulary.filter((value) => usedSet.has(value));
};

export const collectLegendEntries = (diagram: Diagram): LegendEntries => ({
  nodeTypes: presentIn(
    NODE_TYPES,
    diagram.nodes.map((node) => node.type),
  ),
  zoneKinds: presentIn(
    ZONE_KINDS,
    diagram.zones.map((zone) => zone.kind),
  ),
  linkStyles: presentIn(
    LINK_STYLES,
    diagram.links.map((link) => link.style),
  ),
  linkDirections: presentIn(
    LINK_DIRECTIONS,
    diagram.links.map((link) => link.direction),
  ),
});

const PADDING = 12;
const ROW_HEIGHT = 24;
const SAMPLE_WIDTH = 32;
const TEXT_X = PADDING + SAMPLE_WIDTH + 10;
const FONT_SIZE = 12;
const MIN_WIDTH = 240;

interface LegendRow {
  readonly sample: (top: number) => string;
  readonly label: string;
}

interface LegendSection {
  readonly heading: string;
  readonly rows: readonly LegendRow[];
}

const lineSample = (top: number, style: LinkStyle, direction: LinkDirection): string => {
  const y = top + ROW_HEIGHT / 2;
  return linkLine(style, direction, { x: PADDING, y }, { x: PADDING + SAMPLE_WIDTH, y });
};

const sectionsOf = (entries: LegendEntries): LegendSection[] =>
  [
    {
      heading: LEGEND_HEADINGS.nodes,
      rows: entries.nodeTypes.map((type) => ({
        sample: (top: number) => nodeSymbol(type, PADDING + 6, top + 2, 20),
        label: NODE_TYPE_LABELS[type],
      })),
    },
    {
      heading: LEGEND_HEADINGS.zones,
      rows: entries.zoneKinds.map((kind) => ({
        sample: (top: number) => zoneRect(kind, PADDING + 2, top + 4, SAMPLE_WIDTH - 4, 16),
        label: ZONE_KIND_LABELS[kind],
      })),
    },
    {
      heading: LEGEND_HEADINGS.styles,
      rows: entries.linkStyles.map((style) => ({
        sample: (top: number) => lineSample(top, style, 'none'),
        label: LINK_STYLE_LABELS[style],
      })),
    },
    {
      heading: LEGEND_HEADINGS.directions,
      rows: entries.linkDirections.map((direction) => ({
        sample: (top: number) => lineSample(top, 'solid', direction),
        label: LINK_DIRECTION_LABELS[direction],
      })),
    },
  ].filter((section) => section.rows.length > 0);

interface TextStyle {
  readonly fontSize?: number;
  readonly fill?: string;
  /** Attributs supplémentaires, autres que `font-size` et `fill`. */
  readonly extra?: string;
}

const text = (x: number, y: number, content: string, style: TextStyle = {}): string =>
  `<text x="${num(x)}" y="${num(y)}" font-size="${style.fontSize ?? FONT_SIZE}" ` +
  `fill="${style.fill ?? INK}"${style.extra ?? ''}>${escapeXml(content)}</text>`;

/** Légende générée : symboles, pourtours et traits présents, puis la mention de notation (DEC-0038). */
export const renderLegend = (entries: LegendEntries): SvgBlock => {
  const parts: string[] = [];
  let cursor = PADDING + 14;
  let width = MIN_WIDTH;
  parts.push(
    text(PADDING, cursor, LEGEND_HEADINGS.title, { fontSize: 14, extra: ' font-weight="700"' }),
  );
  cursor += 10;

  for (const section of sectionsOf(entries)) {
    cursor += 18;
    parts.push(
      text(PADDING, cursor, section.heading, { fill: MUTED_INK, extra: ' font-weight="600"' }),
    );
    cursor += 6;
    for (const row of section.rows) {
      parts.push(row.sample(cursor));
      parts.push(text(TEXT_X, cursor + ROW_HEIGHT / 2 + 4, row.label));
      width = Math.max(width, TEXT_X + estimateTextWidth(row.label, FONT_SIZE) + PADDING);
      cursor += ROW_HEIGHT;
    }
  }

  cursor += 22;
  parts.push(
    text(PADDING, cursor, NOTATION_NOTICE, { fill: MUTED_INK, extra: ' font-style="italic"' }),
  );
  width = Math.max(width, PADDING + estimateTextWidth(NOTATION_NOTICE, FONT_SIZE) + PADDING);
  const height = cursor + PADDING;

  const frame =
    `<rect width="${num(width)}" height="${num(height)}" fill="${PAPER}" ` +
    `stroke="${INK}" stroke-width="1"/>`;
  return { markup: [frame, ...parts].join(''), width, height };
};
