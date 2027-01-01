import { err, ok, type Result } from '../result';
import type { Diagram, DiagramLink, DiagramNode, NodeAnchor, Point, Rect, Zone } from './diagram';
import { CURRENT_SCHEMA_VERSION, type Hosting, type Project, type ProjectMeta } from './project';
import { migrateProject, type JsonObject } from './project-migrations';
import {
  ANCHOR_SIDES,
  LINK_DIRECTIONS,
  LINK_STYLES,
  NODE_TYPES,
  ZONE_KINDS,
  type DiagramView,
} from './vocabulary';

export type ProjectParseError = 'INVALID_JSON' | 'INVALID_SHAPE' | 'SCHEMA_VERSION_UNSUPPORTED';

type Guard<T> = (value: unknown) => value is T;

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isInteger = (value: unknown): value is number => Number.isInteger(value);
const isNonNegative = (value: unknown): value is number => isFiniteNumber(value) && value >= 0;
const isIsoDate = (value: unknown): value is string =>
  isString(value) && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isOneOf =
  <T extends string>(values: readonly T[]): Guard<T> =>
  (value): value is T =>
    values.some((candidate) => candidate === value);

/** Champs facultatifs : absents, ils sont omis ; présents, ils doivent satisfaire `guard`. */
const optionalFields = <K extends string, T>(
  raw: JsonObject,
  keys: readonly K[],
  guard: Guard<T>,
): Partial<Record<K, T>> | null => {
  const fields: Partial<Record<K, T>> = {};
  for (const key of keys) {
    const value = raw[key];
    if (value === undefined) continue;
    if (!guard(value)) return null;
    fields[key] = value;
  }
  return fields;
};

const parseList = <T>(raw: unknown, parseItem: (item: unknown) => T | null): T[] | null => {
  if (!Array.isArray(raw)) return null;
  const items: T[] = [];
  for (const item of raw) {
    const parsed = parseItem(item);
    if (parsed === null) return null;
    items.push(parsed);
  }
  return items;
};

const parsePoint = (raw: unknown): Point | null => {
  if (!isObject(raw)) return null;
  const { x, y } = raw;
  return isFiniteNumber(x) && isFiniteNumber(y) ? { x, y } : null;
};

const parseRect = (raw: unknown): Rect | null => {
  if (!isObject(raw)) return null;
  const { x, y, width, height } = raw;
  if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isNonNegative(width) || !isNonNegative(height)) {
    return null;
  }
  return { x, y, width, height };
};

const isAnchor = (value: unknown): value is NodeAnchor => {
  if (!isObject(value)) return false;
  const { side, offset } = value;
  return isOneOf(ANCHOR_SIDES)(side) && isFiniteNumber(offset) && offset >= 0 && offset <= 1;
};

const parseNode = (raw: unknown): DiagramNode | null => {
  if (!isObject(raw)) return null;
  const { id, type, label } = raw;
  const position = parsePoint(raw['position']);
  const details = optionalFields(raw, ['ip', 'model', 'technology', 'notes'], isString);
  const anchors = optionalFields(raw, ['sourceAnchor', 'targetAnchor'], isAnchor);
  if (!isString(id) || !isOneOf(NODE_TYPES)(type) || !isString(label)) return null;
  if (position === null || details === null || anchors === null) return null;
  return { id, type, label, position, ...details, ...anchors };
};

const parseLink = (raw: unknown): DiagramLink | null => {
  if (!isObject(raw)) return null;
  const { id, from, to, direction, style } = raw;
  const texts = optionalFields(raw, ['protocol', 'bandwidth'], isString);
  const numbers = optionalFields(raw, ['port'], isInteger);
  if (!isString(id) || !isString(from) || !isString(to)) return null;
  if (!isOneOf(LINK_DIRECTIONS)(direction) || !isOneOf(LINK_STYLES)(style)) return null;
  const waypoints = raw['waypoints'] === undefined ? [] : parseList(raw['waypoints'], parsePoint);
  if (texts === null || numbers === null || waypoints === null) return null;
  const bends = waypoints.length > 0 ? { waypoints } : {};
  return { id, from, to, ...texts, ...numbers, direction, style, ...bends };
};

const parseZone = (raw: unknown): Zone | null => {
  if (!isObject(raw)) return null;
  const { id, kind, label } = raw;
  const rect = parseRect(raw['rect']);
  const texts = optionalFields(raw, ['parentId', 'cidr'], isString);
  const numbers = optionalFields(raw, ['vlanId'], isInteger);
  if (!isString(id) || !isOneOf(ZONE_KINDS)(kind) || !isString(label)) return null;
  if (rect === null || texts === null || numbers === null) return null;
  return { id, kind, label, rect, ...texts, ...numbers };
};

/** Le schéma doit déclarer la vue de l'emplacement qu'il occupe dans le projet. */
const parseDiagram = (raw: unknown, view: DiagramView): Diagram | null => {
  if (!isObject(raw) || raw['view'] !== view) return null;
  const nodes = parseList(raw['nodes'], parseNode);
  const links = parseList(raw['links'], parseLink);
  const zones = parseList(raw['zones'], parseZone);
  if (nodes === null || links === null || zones === null) return null;
  return { view, nodes, links, zones };
};

const parseMeta = (raw: unknown): ProjectMeta | null => {
  if (!isObject(raw)) return null;
  const { name, title, version, date, author } = raw;
  if (!isString(name) || !isString(title) || !isString(version) || !isString(author)) return null;
  if (!isIsoDate(date)) return null;
  return { name, title, version, date, author };
};

const parseHosting = (raw: unknown): Hosting | null => {
  if (!isObject(raw)) return null;
  const { applicationId, serverId } = raw;
  return isString(applicationId) && isString(serverId) ? { applicationId, serverId } : null;
};

const parseJson = (text: string): Result<unknown, 'INVALID_JSON'> => {
  try {
    return ok(JSON.parse(text));
  } catch {
    return err('INVALID_JSON');
  }
};

export const serializeProject = (project: Project): string => JSON.stringify(project, null, 2);

/**
 * Lit un projet JSON : le migre vers la version courante, puis vérifie sa forme (types, vocabulaire).
 * La cohérence (ids, liens, zones, hébergement) relève de `validateProject`.
 */
export const parseProject = (text: string): Result<Project, ProjectParseError> => {
  const json = parseJson(text);
  if (!json.ok) return json;
  if (!isObject(json.value)) return err('INVALID_SHAPE');
  const migrated = migrateProject(json.value);
  if (!migrated.ok) return migrated;
  const raw = migrated.value;

  const { id } = raw;

  const meta = parseMeta(raw['meta']);
  const network = parseDiagram(raw['network'], 'network');
  const functional = parseDiagram(raw['functional'], 'functional');
  const hosting = parseList(raw['hosting'], parseHosting);
  if (
    !isString(id) ||
    meta === null ||
    network === null ||
    functional === null ||
    hosting === null
  ) {
    return err('INVALID_SHAPE');
  }
  return ok({
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id,
    meta,
    network,
    functional,
    hosting,
  });
};
