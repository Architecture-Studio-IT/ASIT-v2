import type { IdGenerator } from '@asit/application';
import {
  err,
  nodeTypesOf,
  ok,
  zoneKindsOf,
  type Diagram,
  type DiagramLink,
  type DiagramNode,
  type DiagramView,
  type NodeType,
  type Point,
  type Project,
  type Rect,
  type Result,
  type Zone,
  type ZoneKind,
} from '@asit/domain';
import { ViewModel } from '../core/view-model';
import { EditorHistory } from './editor-history';
import { withZoneParents, zonesContaining } from './zone-geometry';

export interface EditorSnapshot extends Pick<Diagram, 'nodes' | 'links' | 'zones'> {
  readonly activeView: DiagramView;
  readonly selection: readonly string[];
  readonly palette: readonly NodeType[];
  readonly selectedNode?: DiagramNode | undefined;
  readonly fields: readonly ('ip' | 'technology' | 'model')[];
  readonly nodeZones: Readonly<Record<string, readonly string[]>>;
  readonly completeness: { readonly linksWithoutProtocol: readonly string[] };
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly dirty: boolean;
}

export type NodePatch = Partial<
  Pick<DiagramNode, 'label' | 'ip' | 'model' | 'technology' | 'notes'>
>;

export type LinkPatch = Partial<
  Pick<DiagramLink, 'protocol' | 'bandwidth' | 'direction' | 'style'>
> & { readonly port?: string | number };
export type ZonePatch = Partial<Pick<Zone, 'label' | 'cidr' | 'vlanId'>>;

type Elements = Pick<Diagram, 'nodes' | 'links' | 'zones'>;

function existingIds({ nodes, links, zones }: Elements, ids: readonly string[]): string[] {
  const available = new Set([...nodes, ...links, ...zones].map((item) => item.id));
  return [...new Set(ids)].filter((id) => available.has(id));
}

const fieldsByType = {
  server: ['ip', 'model'],
  switch: ['ip', 'model'],
  router: ['ip', 'model'],
  firewall: ['ip', 'model'],
  storage: ['ip', 'model'],
  endpoint: ['ip', 'model'],
  internet: [],
  'cloud-gateway': ['ip'],
  application: ['technology'],
  middleware: ['technology'],
  database: ['technology'],
  'cloud-service': ['technology'],
  'external-actor': [],
} as const satisfies Record<NodeType, EditorSnapshot['fields']>;

function snapshot(
  history: EditorHistory,
  saved: Project,
  activeView: DiagramView,
  selection: readonly string[],
): EditorSnapshot {
  const { nodes, links, zones } = history.project[activeView];
  const selectedNode =
    selection.length === 1 ? nodes.find((n) => n.id === selection[0]) : undefined;
  return {
    selectedNode,
    fields: selectedNode ? fieldsByType[selectedNode.type] : [],
    activeView,
    nodes,
    links,
    zones,
    nodeZones: Object.fromEntries(nodes.map((node) => [node.id, zonesContaining(node, zones)])),
    completeness: {
      linksWithoutProtocol: links.filter((link) => !link.protocol?.trim()).map((link) => link.id),
    },
    selection,
    palette: nodeTypesOf(activeView),
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    dirty: history.project !== saved,
  };
}

export class EditorViewModel extends ViewModel<EditorSnapshot> {
  readonly #ids: IdGenerator;
  readonly #history: EditorHistory;
  #saved: Project;

  constructor({ project, ids }: { project: Project; ids: IdGenerator }) {
    const history = new EditorHistory(project);
    super(snapshot(history, project, 'network', []));
    this.#ids = ids;
    this.#history = history;
    this.#saved = project;
  }

  getProject(): Project {
    return this.#history.project;
  }

  setActiveView(view: DiagramView): void {
    this.#history.endMove();
    if (view === this.getSnapshot().activeView) return;
    this.setState(snapshot(this.#history, this.#saved, view, []));
  }

  addNode(
    type: NodeType,
    position: Point,
    label: string = type,
  ): Result<string, 'NODE_TYPE_NOT_IN_VIEW'> {
    this.#history.endMove();
    const { nodes, palette } = this.getSnapshot();
    if (!palette.includes(type)) return err('NODE_TYPE_NOT_IN_VIEW');
    const id = this.#ids.next();
    this.#commit({ nodes: [...nodes, { id, type, label, position: { ...position } }] });
    return ok(id);
  }

  moveNode(id: string, position: Point): void {
    const { nodes } = this.getSnapshot();
    const index = nodes.findIndex((item) => item.id === id);
    const node = nodes[index];
    if (!node) {
      this.#history.endMove();
      return;
    }
    if (node.position.x === position.x && node.position.y === position.y) return;
    this.#commit({ nodes: nodes.with(index, { ...node, position: { ...position } }) }, id);
  }

  updateNode(id: string, patch: NodePatch): void {
    this.#history.endMove();
    const { nodes } = this.getSnapshot();
    const index = nodes.findIndex((item) => item.id === id);
    const node = nodes[index];
    if (!node) return;
    const updated = { ...node };
    let changed = false;
    for (const key of ['label', 'ip', 'model', 'technology', 'notes'] as const) {
      const value = patch[key];
      if (value !== undefined && value !== node[key]) {
        updated[key] = value;
        changed = true;
      }
    }
    if (changed) this.#commit({ nodes: nodes.with(index, updated) });
  }

  connect(from: string, to: string): Result<string, 'LINK_UNKNOWN_NODE' | 'LINK_SELF'> {
    this.#history.endMove();
    const { nodes, links } = this.getSnapshot();
    if (!nodes.some((node) => node.id === from) || !nodes.some((node) => node.id === to))
      return err('LINK_UNKNOWN_NODE');
    if (from === to) return err('LINK_SELF');
    const id = this.#ids.next();
    this.#commit({ links: [...links, { id, from, to, direction: 'none', style: 'solid' }] });
    return ok(id);
  }

  updateLink(id: string, patch: LinkPatch): void {
    this.#history.endMove();
    const { links } = this.getSnapshot();
    const index = links.findIndex((link) => link.id === id);
    const link = links[index];
    if (!link) return;
    const updated = { ...link };
    if (patch.protocol !== undefined) updated.protocol = patch.protocol;
    if (patch.bandwidth !== undefined) updated.bandwidth = patch.bandwidth;
    if (patch.direction !== undefined) updated.direction = patch.direction;
    if (patch.style !== undefined) updated.style = patch.style;
    if (patch.port !== undefined) {
      const port = String(patch.port).trim();
      if (!port) delete updated.port;
      else if (/^\d+$/.test(port) && Number(port) <= 65535) updated.port = Number(port);
      else return;
    }
    if (
      updated.protocol !== link.protocol ||
      updated.bandwidth !== link.bandwidth ||
      updated.direction !== link.direction ||
      updated.style !== link.style ||
      updated.port !== link.port
    ) {
      this.#commit({ links: links.with(index, updated) });
    }
  }

  addZone(kind: ZoneKind, rect: Rect): Result<string, 'ZONE_KIND_NOT_IN_VIEW'> {
    this.#history.endMove();
    const { activeView, zones } = this.getSnapshot();
    if (!zoneKindsOf(activeView).includes(kind)) return err('ZONE_KIND_NOT_IN_VIEW');
    const id = this.#ids.next();
    this.#commit({
      zones: withZoneParents([...zones, { id, kind, label: kind, rect: { ...rect } }]),
    });
    return ok(id);
  }

  updateZone(id: string, patch: ZonePatch): void {
    this.#history.endMove();
    const { zones } = this.getSnapshot();
    const index = zones.findIndex((zone) => zone.id === id);
    const zone = zones[index];
    if (!zone) return;
    const updated = { ...zone };
    if (patch.label !== undefined) updated.label = patch.label;
    if (patch.cidr !== undefined) updated.cidr = patch.cidr;
    if (patch.vlanId !== undefined) updated.vlanId = patch.vlanId;
    if (
      updated.label !== zone.label ||
      updated.cidr !== zone.cidr ||
      updated.vlanId !== zone.vlanId
    ) {
      this.#commit({ zones: zones.with(index, updated) });
    }
  }

  moveZone(id: string, rect: Rect): void {
    this.#history.endMove();
    const { zones } = this.getSnapshot();
    const index = zones.findIndex((zone) => zone.id === id);
    const zone = zones[index];
    if (
      !zone ||
      (['x', 'y', 'width', 'height'] as const).every((key) => rect[key] === zone.rect[key])
    )
      return;
    this.#commit({ zones: withZoneParents(zones.with(index, { ...zone, rect: { ...rect } })) });
  }

  select(ids: readonly string[]): void {
    this.#history.endMove();
    const state = this.getSnapshot();
    const selection = existingIds(state, ids);
    this.setState(snapshot(this.#history, this.#saved, state.activeView, selection));
  }

  deleteSelection(): void {
    this.#history.endMove();
    const { activeView, nodes, links, zones, selection } = this.getSnapshot();
    if (!selection.length) return;
    const removed = new Set(selection);
    const project = this.getProject();
    const diagram = {
      ...project[activeView],
      nodes: nodes.filter(({ id }) => !removed.has(id)),
      links: links.filter(
        ({ id, from, to }) => !removed.has(id) && !removed.has(from) && !removed.has(to),
      ),
      zones: withZoneParents(zones.filter((zone) => !removed.has(zone.id))),
    };
    const endpoint = activeView === 'network' ? 'serverId' : 'applicationId';
    const hosting = project.hosting.filter((link) => !removed.has(link[endpoint]));
    this.#history.commit({ ...project, [activeView]: diagram, hosting });
    this.setState(snapshot(this.#history, this.#saved, activeView, []));
  }

  undo(): void {
    this.#history.undo();
    if (this.getSnapshot().canUndo) this.#restore();
  }

  redo(): void {
    this.#history.redo();
    if (this.getSnapshot().canRedo) this.#restore();
  }

  markSaved(): void {
    this.#history.endMove();
    this.#saved = this.getProject();
    if (this.getSnapshot().dirty) this.setState({ ...this.getSnapshot(), dirty: false });
  }

  #commit(changes: Partial<Elements>, movingId?: string): void {
    const project = this.getProject();
    const { activeView, selection } = this.getSnapshot();
    const diagram = { ...project[activeView], ...changes };
    this.#history.commit({ ...project, [activeView]: diagram }, movingId);
    this.setState(snapshot(this.#history, this.#saved, activeView, selection));
  }

  #restore(): void {
    const { activeView, selection } = this.getSnapshot();
    const remaining = existingIds(this.getProject()[activeView], selection);
    this.setState(snapshot(this.#history, this.#saved, activeView, remaining));
  }
}
