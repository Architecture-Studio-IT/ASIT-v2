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

const arrowMarker = (id: string, size: number, refX: number): string =>
  `<marker id="${id}" viewBox="0 0 10 10" refX="${refX}" refY="5" ` +
  `markerWidth="${size}" markerHeight="${size}" markerUnits="userSpaceOnUse" orient="auto-start-reverse">` +
  `<path d="M0 0L10 5L0 10Z" fill="${INK}"/></marker>`;

/** La flèche d'un trait épais est plus grande et dépasse son extrémité, sinon le trait la recouvre. */
export const ARROW_MARKER_DEFS =
  `<defs>${arrowMarker(ARROW_MARKER_ID, 10, 10)}` +
  `${arrowMarker(`${ARROW_MARKER_ID}-thick`, 16, 6)}</defs>`;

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

const arrowMarkers = (style: LinkStyle, direction: LinkDirection): string => {
  const marker = `url(#${ARROW_MARKER_ID}${style === 'thick' ? '-thick' : ''})`;
  if (direction === 'forward') return ` marker-end="${marker}"`;
  if (direction === 'both') return ` marker-start="${marker}" marker-end="${marker}"`;
  return '';
};

const strokeOf = (style: LinkStyle, direction: LinkDirection): string => {
  const { width, dasharray } = LINK_STROKES[style];
  const dash = dasharray === undefined ? '' : ` stroke-dasharray="${dasharray}"`;
  return `stroke="${INK}" stroke-width="${width}"${dash}${arrowMarkers(style, direction)}`;
};

/** Segment d'exemple de la légende : trait selon `style`, flèche(s) selon `direction`. */
export const linkLine = (
  style: LinkStyle,
  direction: LinkDirection,
  from: { readonly x: number; readonly y: number },
  to: { readonly x: number; readonly y: number },
): string =>
  `<line x1="${num(from.x)}" y1="${num(from.y)}" x2="${num(to.x)}" y2="${num(to.y)}" ` +
  `${strokeOf(style, direction)}/>`;

/** Tracé d'un lien du schéma ; `path` vient de `linkPath` (domain), comme dans l'éditeur. */
export const linkTrace = (style: LinkStyle, direction: LinkDirection, path: string): string =>
  `<path d="${path}" fill="none" ${strokeOf(style, direction)}/>`;

/** Texte coupé par « … » s'il dépasse `width`. */
const truncate = (text: string, width: number, fontSize: number): string => {
  if (estimateTextWidth(text, fontSize) <= width) return text;
  const kept = [...text];
  while (kept.length && estimateTextWidth(`${kept.join('')}…`, fontSize) > width) kept.pop();
  return `${kept.join('').trimEnd()}…`;
};

/** Texte sur une ligne, ou sur deux lignes plus petites s'il est trop long. */
export const fitLabel = (
  text: string,
  width: number,
): { readonly lines: readonly string[]; readonly fontSize: number } => {
  if (estimateTextWidth(text, 13) <= width) return { lines: [text], fontSize: 13 };
  const fontSize = 11;
  const words = text.split(' ');
  let count = words.length;
  while (count > 1 && estimateTextWidth(words.slice(0, count).join(' '), fontSize) > width) count--;
  const lines = [words.slice(0, count).join(' '), words.slice(count).join(' ')]
    .filter((line) => line !== '')
    .map((line) => truncate(line, width, fontSize));
  return { lines, fontSize };
};
