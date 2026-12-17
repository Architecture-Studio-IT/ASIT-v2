export { renderProjectSvg } from './svg/render-project-svg';
export { SvgProjectRenderer } from './svg/svg-project.renderer';

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

const escapeCell = (cell: string): string => {
  // Neutralise l'injection de formules à l'ouverture dans un tableur.
  const safe = FORMULA_PREFIX.test(cell) ? `'${cell}` : cell;
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

/** Sérialise des lignes en CSV (RFC 4180, séparateur virgule, fin de ligne CRLF). */
export const toCsv = (rows: readonly (readonly string[])[]): string =>
  rows.map((row) => row.map(escapeCell).join(',')).join('\r\n');
