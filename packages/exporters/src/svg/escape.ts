const XML_ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

/** Caractères que XML 1.0 refuse même échappés : contrôles C0 (hors tab, LF, CR), U+FFFE/U+FFFF, demi-paires isolées. */
const FORBIDDEN_XML_CHARS =
  // eslint-disable-next-line no-control-regex -- ces caractères de contrôle sont précisément ceux à retirer.
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/** Échappe un texte utilisateur pour un nœud texte ou un attribut SVG : le document reste bien formé. */
export const escapeXml = (text: string): string =>
  text.replace(FORBIDDEN_XML_CHARS, '').replace(/[&<>"']/g, (char) => XML_ENTITIES[char] ?? char);
