import { NODE_SYMBOLS, ZONE_STROKES, tokens } from '@asit/design-tokens';
import type { LinkDirection, LinkStyle, NodeType, ZoneKind } from '@asit/domain';

/** Bloc SVG déjà mis en page à partir de l'origine (0, 0), avec ses dimensions. */
export interface SvgBlock {
  readonly markup: string;
  readonly width: number;
  readonly height: number;
}

export const FONT_FAMILY = 'system-ui, sans-serif';
export const INK = tokens.color.foreground;
export const MUTED_INK = '#4a5565';
export const PAPER = '#ffffff';
export const ZONE_FILL = '#eef2f7';
export const ZONE_INK = '#667990';
export const ARROW_MARKER_ID = 'asit-arrow';

/** Largeur approximative d'un texte, légèrement majorée (pas de mesure de police dans un rendu pur). */
export const estimateTextWidth = (text: string, fontSize: number): number =>
  Math.ceil([...text].length * fontSize * 0.52);

/** Nombre formaté à deux décimales au plus : sortie stable, sans bruit flottant. */
export const num = (value: number): string => String(Math.round(value * 100) / 100);

export const ARROW_MARKER_DEFS =
  `<defs><marker id="${ARROW_MARKER_ID}" viewBox="0 0 10 10" refX="10" refY="5" ` +
  `markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse">` +
  `<path d="M0 0L10 5L0 10Z" fill="${INK}"/></marker></defs>`;

/** Symbole d'un type de nœud (forme + icône, sans dépendre de la couleur), carré de `size` en (x, y). */
export const nodeSymbol = (type: NodeType, x: number, y: number, size: number): string => {
  const { shape, icon } = NODE_SYMBOLS[type];
  return (
    `<g transform="translate(${num(x)} ${num(y)}) scale(${num(size / 36)})" stroke="${INK}" ` +
    `stroke-linejoin="round" stroke-linecap="round">` +
    `<path d="${shape}" fill="${INK}" fill-opacity="0.07" stroke-width="1.5"/>` +
    `<path d="${icon}" transform="translate(6 6)" fill="none" stroke-width="1.7"/></g>`
  );
};

/** Rectangle de zone avec le pourtour propre à son type. */
export const zoneRect = (kind: ZoneKind, x: number, y: number, width: number, height: number) => {
  const stroke = ZONE_STROKES[kind];
  const dash = 'dasharray' in stroke ? ` stroke-dasharray="${stroke.dasharray}"` : '';
  const radius = Math.min(stroke.radius, width / 2, height / 2);
  return (
    `<rect x="${num(x)}" y="${num(y)}" width="${num(width)}" height="${num(height)}" ` +
    `rx="${num(radius)}" fill="${ZONE_FILL}" stroke="${ZONE_INK}" stroke-width="${stroke.width}"` +
    `${dash} stroke-linecap="round"/>`
  );
};

const LINK_STROKES: Readonly<Record<LinkStyle, { width: number; dasharray?: string }>> = {
  solid: { width: 2 },
  dashed: { width: 2, dasharray: '8 5' },
  thick: { width: 5 },
};

const arrowMarkers = (direction: LinkDirection): string => {
  const marker = `url(#${ARROW_MARKER_ID})`;
  if (direction === 'forward') return ` marker-end="${marker}"`;
  if (direction === 'both') return ` marker-start="${marker}" marker-end="${marker}"`;
  return '';
};

/** Segment de lien : trait selon `style`, flèche(s) selon `direction`. */
export const linkLine = (
  style: LinkStyle,
  direction: LinkDirection,
  from: { readonly x: number; readonly y: number },
  to: { readonly x: number; readonly y: number },
): string => {
  const stroke = LINK_STROKES[style];
  const dash = stroke.dasharray === undefined ? '' : ` stroke-dasharray="${stroke.dasharray}"`;
  return (
    `<line x1="${num(from.x)}" y1="${num(from.y)}" x2="${num(to.x)}" y2="${num(to.y)}" ` +
    `stroke="${INK}" stroke-width="${stroke.width}"${dash}${arrowMarkers(direction)}/>`
  );
};
