import type {
  ExportDiagramUseCase,
  ExportErrorCode,
  ExportFormat,
  IdGenerator,
  LayoutEngine,
  LayoutResult,
  SaveProjectUseCase,
} from '@asit/application';
import {
  err,
  linkPath,
  nodeTypesOf,
  ok,
  waypointIndexAt,
  zoneKindsOf,
  type AnchorEnd,
  type Diagram,
  type DiagramLink,
  type DiagramNode,
  type DiagramView,
  type NodeAnchor,
  type NodeType,
  type Point,
  type Project,
  type ProjectMeta,
  type Rect,
  type Result,
  type Zone,
  type ZoneKind,
} from '@asit/domain';
import type { Scheduler } from '../core/scheduler';
import { ViewModel } from '../core/view-model';
import {
  align,
  distribute,
  snapToGuides,
  type Alignment,
  type Axis,
  type Guide,
  type Moves,
} from './editor-arrange';
import {
  cloneElements,
  COPY_OFFSET,
  EditorClipboard,
  pickElements,
  type Elements,
  type PasteError,
} from './editor-clipboard';
import { EditorHistory } from './editor-history';
import { linksAfterMove, withWaypoints } from './editor-waypoints';
import { withZoneParents, zonesContaining } from './zone-geometry';

export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';
export type ExportStatus = 'idle' | 'exporting' | 'done' | 'error';
export type LayoutStatus = 'idle' | 'running' | 'error';

export interface EditorSnapshot extends Pick<Diagram, 'nodes' | 'links' | 'zones'> {
  readonly meta: ProjectMeta;
  readonly saveStatus: SaveStatus;
  readonly exportStatus: ExportStatus;
  /** Code de l'échec quand `exportStatus` vaut `error`. */
  readonly exportError?: ExportErrorCode | undefined;
  /** Nom du dernier fichier exporté quand `exportStatus` vaut `done`. */
  readonly exportedFileName?: string | undefined;
  /** Disposition automatique : `error` quand le moteur a échoué (le schéma n'a pas été modifié). */
  readonly layoutStatus: LayoutStatus;
  /**
   * Demande de recadrage : augmente quand une disposition automatique modifie la vue affichée.
   * L'UI recadre la vue sur le schéma à chaque changement de valeur.
   */
  readonly fitRequest: number;
  /** Vrai quand le dernier collage a été refusé : les éléments copiés viennent de l'autre vue. */
  readonly pasteRefused: boolean;
  readonly activeView: DiagramView;
  readonly selection: readonly string[];
  /** Au moins deux nœuds ou zones sélectionnés. */
  readonly canAlign: boolean;
  /** Au moins trois nœuds ou zones sélectionnés. */
  readonly canDistribute: boolean;
  readonly palette: readonly NodeType[];
  readonly selectedNode?: DiagramNode | undefined;
  readonly fields: readonly ('ip' | 'technology' | 'model')[];
  readonly nodeZones: Readonly<Record<string, readonly string[]>>;
  readonly completeness: {
    readonly linksWithoutProtocol: readonly string[];
    /** Flux fonctionnels sans sens (obligatoire en vue fonctionnelle) ; toujours vide en vue réseau. */
    readonly linksWithoutDirection: readonly string[];
  };
  /** Lien « héberge » : serveur hôte de chaque application hébergée. */
  readonly hostedBy: Readonly<Record<string, string>>;
  /** Lien « héberge » : applications hébergées par chaque serveur. */
  readonly hosts: Readonly<Record<string, readonly string[]>>;
  /** Serveurs du schéma réseau pouvant héberger une application. */
  readonly servers: readonly DiagramNode[];
  /** Applications du schéma fonctionnel pouvant être hébergées. */
  readonly applications: readonly DiagramNode[];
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
export type MetaPatch = Partial<Pick<ProjectMeta, 'title' | 'version' | 'author'>>;

interface SaveState {
  /** Dernière version du projet enregistrée (ou ouverte). */
  readonly saved: Project;
  readonly saving: boolean;
  readonly failed: boolean;
}

type ExportState = Pick<EditorSnapshot, 'exportStatus' | 'exportError' | 'exportedFileName'>;

const IDLE_EXPORT: ExportState = { exportStatus: 'idle' };

function saveStatusOf(project: Project, { saved, saving, failed }: SaveState): SaveStatus {
  if (saving) return 'saving';
  if (failed) return 'error';
  return project === saved ? 'saved' : 'unsaved';
}

function existingIds({ nodes, links, zones }: Elements, ids: readonly string[]): string[] {
  const available = new Set([...nodes, ...links, ...zones].map((item) => item.id));
  return [...new Set(ids)].filter((id) => available.has(id));
}

const RECT_KEYS = ['x', 'y', 'width', 'height'] as const;

/**
 * Applique une disposition au schéma ; le même schéma est rendu quand rien ne bouge. Les points de passage, choisis pour les
 * anciennes positions, sont effacés.
 */
function withLayout(diagram: Diagram, { positions, zoneRects }: LayoutResult): Diagram {
  let changed = false;
  const nodes = diagram.nodes.map((node) => {
    const position = positions[node.id];
    if (!position || (position.x === node.position.x && position.y === node.position.y))
      return node;
    changed = true;
    return { ...node, position: { x: position.x, y: position.y } };
  });
  const zones = diagram.zones.map((zone) => {
    const rect = zoneRects[zone.id];
    if (!rect || RECT_KEYS.every((key) => rect[key] === zone.rect[key])) return zone;
    changed = true;
    return { ...zone, rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height } };
  });
  const links = diagram.links.map((link) => {
    if (!link.waypoints) return link;
    changed = true;
    return withWaypoints(link, []);
  });
  return changed ? { ...diagram, nodes, links, zones: withZoneParents(zones) } : diagram;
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
  save: SaveState,
  exportState: ExportState,
  layoutStatus: LayoutStatus,
  fitRequest: number,
  pasteRefused: boolean,
  activeView: DiagramView,
  selection: readonly string[],
): EditorSnapshot {
  const { project } = history;
  const { nodes, links, zones } = project[activeView];
  const selectedNode =
    selection.length === 1 ? nodes.find((n) => n.id === selection[0]) : undefined;
  const arrangeable = [...nodes, ...zones].filter(({ id }) => selection.includes(id)).length;
  const hosts: Record<string, string[]> = {};
  for (const { applicationId, serverId } of project.hosting)
    (hosts[serverId] ??= []).push(applicationId);
  return {
    meta: project.meta,
    saveStatus: saveStatusOf(project, save),
    exportStatus: exportState.exportStatus,
    exportError: exportState.exportError,
    exportedFileName: exportState.exportedFileName,
    layoutStatus,
    fitRequest,
    pasteRefused,
    selectedNode,
    fields: selectedNode ? fieldsByType[selectedNode.type] : [],
    activeView,
    nodes,
    links,
    zones,
    nodeZones: Object.fromEntries(nodes.map((node) => [node.id, zonesContaining(node, zones)])),
    completeness: {
      linksWithoutProtocol: links.filter((link) => !link.protocol?.trim()).map((link) => link.id),
      linksWithoutDirection:
        activeView === 'functional'
          ? links.filter((link) => link.direction === 'none').map((link) => link.id)
          : [],
    },
    hostedBy: Object.fromEntries(
      project.hosting.map(({ applicationId, serverId }) => [applicationId, serverId]),
    ),
    hosts,
    servers: project.network.nodes.filter((node) => node.type === 'server'),
    applications: project.functional.nodes.filter((node) => node.type === 'application'),
    selection,
    canAlign: arrangeable >= 2,
    canDistribute: arrangeable >= 3,
    palette: nodeTypesOf(activeView),
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    dirty: project !== save.saved,
  };
}

export class EditorViewModel extends ViewModel<EditorSnapshot> {
  readonly #ids: IdGenerator;
  readonly #history: EditorHistory;
  readonly #saveProject: SaveProjectUseCase;
  readonly #exportDiagram: ExportDiagramUseCase;
  readonly #layoutEngine: LayoutEngine;
  readonly #scheduler: Scheduler;
  readonly #clipboard: EditorClipboard;
  #save: SaveState;
  #export: ExportState = IDLE_EXPORT;
  #layoutStatus: LayoutStatus = 'idle';
  #fitRequest = 0;
  #pasteRefused = false;
  #saveQueue: Promise<void> = Promise.resolve();
  #cancelScheduledSave: (() => void) | undefined;

  constructor({
    project,
    ids,
    saveProject,
    exportDiagram,
    layoutEngine,
    scheduler,
    clipboard = new EditorClipboard(),
  }: {
    project: Project;
    ids: IdGenerator;
    saveProject: SaveProjectUseCase;
    exportDiagram: ExportDiagramUseCase;
    layoutEngine: LayoutEngine;
    scheduler: Scheduler;
    /** Partagé entre les éditeurs pour copier d'un projet à l'autre. */
    clipboard?: EditorClipboard;
  }) {
    const history = new EditorHistory(project);
    const save = { saved: project, saving: false, failed: false };
    super(snapshot(history, save, IDLE_EXPORT, 'idle', 0, false, 'network', []));
    this.#ids = ids;
    this.#history = history;
    this.#saveProject = saveProject;
    this.#exportDiagram = exportDiagram;
    this.#layoutEngine = layoutEngine;
    this.#scheduler = scheduler;
    this.#clipboard = clipboard;
    this.#save = save;
  }

  getProject(): Project {
    return this.#history.project;
  }

  setActiveView(view: DiagramView): void {
    this.#history.endMove();
    if (view === this.getSnapshot().activeView) return;
    this.#pasteRefused = false;
    this.setState(this.#snapshot(view, []));
  }

  updateMeta(patch: MetaPatch): void {
    this.#history.endMove();
    const project = this.getProject();
    const meta = { ...project.meta };
    let changed = false;
    for (const key of ['title', 'version', 'author'] as const) {
      const value = patch[key];
      if (value !== undefined && value !== meta[key]) {
        meta[key] = value;
        changed = true;
      }
    }
    if (!changed) return;
    this.#history.commit({ ...project, meta });
    const { activeView, selection } = this.getSnapshot();
    this.#changed(activeView, selection);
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
    this.moveElements({ [id]: position });
  }

  /**
   * Déplace ensemble des nœuds (position du centre) et des zones (coin supérieur gauche), en une seule étape
   * annulable. Des déplacements successifs des mêmes éléments restent une seule étape.
   */
  moveElements(moves: Moves): void {
    const { nodes, links, zones } = this.getSnapshot();
    if (![...nodes, ...zones].some(({ id }) => moves[id])) {
      this.#history.endMove();
      return;
    }
    let changed = false;
    const target = (id: string, from: Point): Point | undefined => {
      const to = moves[id];
      if (!to || (to.x === from.x && to.y === from.y)) return undefined;
      changed = true;
      return { x: to.x, y: to.y };
    };
    const movedNodes = nodes.map((node) => {
      const position = target(node.id, node.position);
      return position ? { ...node, position } : node;
    });
    const movedZones = zones.map((zone) => {
      const corner = target(zone.id, zone.rect);
      return corner ? { ...zone, rect: { ...zone.rect, ...corner } } : zone;
    });
    if (!changed) return;
    this.#commit(
      {
        nodes: movedNodes,
        links: linksAfterMove(links, nodes, moves),
        zones: withZoneParents(movedZones),
      },
      Object.keys(moves).sort().join(' '),
    );
  }

  /** Ajuste un déplacement en cours sur les éléments voisins, sans modifier le projet. */
  snapMoves(moves: Moves): { readonly moves: Moves; readonly guides: readonly Guide[] } {
    return snapToGuides(this.getSnapshot(), moves);
  }

  /** Aligne les nœuds et zones sélectionnés, en une étape annulable. */
  alignSelection(alignment: Alignment): void {
    const state = this.getSnapshot();
    this.#arrange(align(state, state.selection, alignment));
  }

  /** Répartit à écarts égaux les nœuds et zones sélectionnés, en une étape annulable. */
  distributeSelection(axis: Axis): void {
    const state = this.getSnapshot();
    this.#arrange(distribute(state, state.selection, axis));
  }

  /** Place le point de départ (`source`) ou d'arrivée (`target`) des liens sur le contour du nœud. */
  moveAnchor(id: string, end: AnchorEnd, { side, offset }: NodeAnchor): void {
    this.#history.endMove();
    const { nodes } = this.getSnapshot();
    const index = nodes.findIndex((item) => item.id === id);
    const node = nodes[index];
    if (!node) return;
    const anchor = { side, offset: Math.min(1, Math.max(0, offset)) };
    const key = end === 'source' ? 'sourceAnchor' : 'targetAnchor';
    const current = node[key];
    if (current?.side === anchor.side && current.offset === anchor.offset) return;
    this.#commit({ nodes: nodes.with(index, { ...node, [key]: anchor }) });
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

  /** Fait passer le lien par `point`, inséré au rang `index` (annulable). */
  addWaypoint(linkId: string, index: number, point: Point): void {
    this.#history.endMove();
    this.#bend(linkId, (waypoints) => waypoints.toSpliced(index, 0, { x: point.x, y: point.y }));
  }

  /** Ajoute un point au milieu du plus long tronçon, sans changer le tracé : utile au clavier. */
  insertWaypoint(linkId: string): void {
    const { links, nodes } = this.getSnapshot();
    const link = links.find(({ id }) => id === linkId);
    const from = nodes.find(({ id }) => id === link?.from);
    const to = nodes.find(({ id }) => id === link?.to);
    if (!link || !from || !to) return;
    const { label } = linkPath(link, from, to);
    this.addWaypoint(linkId, waypointIndexAt(link, from, to, label), label);
  }

  /** Des déplacements successifs du même point forment une seule étape annulable. */
  moveWaypoint(linkId: string, index: number, point: Point): void {
    this.#bend(
      linkId,
      (waypoints) => {
        const current = waypoints[index];
        if (!current || (current.x === point.x && current.y === point.y)) return waypoints;
        return waypoints.with(index, { x: point.x, y: point.y });
      },
      `${linkId}#${index}`,
    );
  }

  removeWaypoint(linkId: string, index: number): void {
    this.#history.endMove();
    this.#bend(linkId, (waypoints) =>
      waypoints[index] ? waypoints.toSpliced(index, 1) : waypoints,
    );
  }

  /** Rend au lien son parcours automatique. */
  resetWaypoints(linkId: string): void {
    this.#history.endMove();
    this.#bend(linkId, (waypoints) => (waypoints.length > 0 ? [] : waypoints));
  }

  #bend(
    linkId: string,
    change: (waypoints: readonly Point[]) => readonly Point[],
    movingId?: string,
  ): void {
    const { links } = this.getSnapshot();
    const index = links.findIndex(({ id }) => id === linkId);
    const link = links[index];
    if (!link) return;
    const current = link.waypoints ?? [];
    const waypoints = change(current);
    if (waypoints === current) return;
    this.#commit({ links: links.with(index, withWaypoints(link, waypoints)) }, movingId);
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

  /** Héberge l'application sur le serveur, ou la détache de son hôte avec `null` (annulable). */
  setHosting(applicationId: string, serverId: string | null): Result<void, 'HOSTING_INVALID'> {
    this.#history.endMove();
    const { hostedBy, applications, servers } = this.getSnapshot();
    if (
      !applications.some(({ id }) => id === applicationId) ||
      (serverId !== null && !servers.some(({ id }) => id === serverId))
    )
      return err('HOSTING_INVALID');
    if ((hostedBy[applicationId] ?? null) === serverId) return ok(undefined);
    const project = this.getProject();
    const hosting = project.hosting.filter((link) => link.applicationId !== applicationId);
    if (serverId !== null) hosting.push({ applicationId, serverId });
    this.#history.commit({ ...project, hosting });
    const { activeView, selection } = this.getSnapshot();
    this.#changed(activeView, selection);
    return ok(undefined);
  }

  select(ids: readonly string[]): void {
    this.#history.endMove();
    const state = this.getSnapshot();
    const selection = existingIds(state, ids);
    this.#pasteRefused = false;
    this.setState(this.#snapshot(state.activeView, selection));
  }

  selectAll(): void {
    const { nodes, links, zones } = this.getSnapshot();
    this.select([...nodes, ...links, ...zones].map(({ id }) => id));
  }

  /** Copie la sélection ; sans nœud ni zone sélectionné, le presse-papiers garde son contenu. */
  copySelection(): boolean {
    this.#history.endMove();
    const state = this.getSnapshot();
    const elements = pickElements(state, state.selection);
    if (!elements) return false;
    this.#clipboard.write({ projectId: this.getProject().id, view: state.activeView, elements });
    return true;
  }

  cutSelection(): void {
    if (this.copySelection()) this.deleteSelection();
  }

  /** Colle dans la vue active et sélectionne les copies. `center` : centre visible du canevas. */
  paste(center?: Point): Result<void, PasteError> {
    this.#history.endMove();
    const state = this.getSnapshot();
    const pasted = this.#clipboard.read(
      { projectId: this.getProject().id, view: state.activeView, diagram: state, center },
      () => this.#ids.next(),
    );
    if (typeof pasted === 'string') {
      this.#pasteRefused = pasted === 'CLIPBOARD_OTHER_VIEW';
      this.setState(this.#snapshot(state.activeView, state.selection));
      return err(pasted);
    }
    this.#insert(pasted);
    return ok(undefined);
  }

  /** Duplique la sélection à côté d'elle-même, sans toucher au presse-papiers. */
  duplicateSelection(): void {
    this.#history.endMove();
    const state = this.getSnapshot();
    const elements = pickElements(state, state.selection);
    if (!elements) return;
    const by = { x: COPY_OFFSET, y: COPY_OFFSET };
    this.#insert(cloneElements(elements, by, () => this.#ids.next()));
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
    this.#changed(activeView, []);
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
    if (this.getSnapshot().saveStatus === 'saved') return;
    this.#setSave({ saved: this.getProject(), saving: false, failed: false });
  }

  /**
   * Enregistre la version courante via `SaveProjectUseCase` (annule l'enregistrement planifié).
   * Les enregistrements sont séquentiels ; un projet déjà enregistré n'est pas réécrit.
   */
  save(): Promise<void> {
    this.#cancelScheduledSave?.();
    this.#cancelScheduledSave = undefined;
    this.#history.endMove();
    const project = this.getProject();
    this.#saveQueue = this.#saveQueue.then(() => this.#persist(project));
    return this.#saveQueue;
  }

  async #persist(project: Project): Promise<void> {
    if (project === this.#save.saved && !this.#save.failed) return;
    this.#setSave({ ...this.#save, saving: true });
    try {
      await this.#saveProject.execute(project);
      this.#setSave({ saved: project, saving: false, failed: false });
    } catch {
      // L'échec est exposé par `saveStatus: 'error'` ; la prochaine commande relance l'enregistrement.
      this.#setSave({ ...this.#save, saving: false, failed: true });
    }
  }

  /** Exporte la vue active telle qu'affichée ; un export déjà en cours rend cet appel sans effet. */
  async exportActiveView(format: ExportFormat): Promise<void> {
    this.#history.endMove();
    if (this.#export.exportStatus === 'exporting') return;
    this.#setExport({ exportStatus: 'exporting' });
    const { activeView } = this.getSnapshot();
    const result = await this.#exportDiagram.execute(this.getProject(), activeView, format);
    this.#setExport(
      result.ok
        ? { exportStatus: 'done', exportedFileName: result.value.fileName }
        : { exportStatus: 'error', exportError: result.error },
    );
  }

  /**
   * Dispose la vue active avec le moteur de disposition, en une seule étape annulable.
   * Une disposition déjà en cours rend cet appel sans effet ; un échec laisse le schéma intact.
   */
  async autoLayout(): Promise<void> {
    this.#history.endMove();
    if (this.#layoutStatus === 'running') return;
    const view = this.getSnapshot().activeView;
    this.#setLayoutStatus('running');
    const result = await this.#layoutEngine.layout(this.getProject()[view]);
    if (!result.ok) {
      this.#setLayoutStatus('error');
      return;
    }
    // La vue disposée est celle de la demande, même si l'utilisateur en a changé entre-temps.
    const project = this.getProject();
    const diagram = withLayout(project[view], result.value);
    if (diagram === project[view]) {
      this.#setLayoutStatus('idle');
      return;
    }
    this.#layoutStatus = 'idle';
    this.#history.commit({ ...project, [view]: diagram });
    const { activeView, selection } = this.getSnapshot();
    // Une disposition terminée après un changement de vue ne recadre pas la vue affichée.
    if (view === activeView) this.#fitRequest += 1;
    this.#changed(activeView, selection);
  }

  #setSave(save: SaveState): void {
    this.#save = save;
    const { activeView, selection } = this.getSnapshot();
    this.setState(this.#snapshot(activeView, selection));
  }

  #setExport(exportState: ExportState): void {
    this.#export = exportState;
    const { activeView, selection } = this.getSnapshot();
    this.setState(this.#snapshot(activeView, selection));
  }

  #setLayoutStatus(layoutStatus: LayoutStatus): void {
    this.#layoutStatus = layoutStatus;
    const { activeView, selection } = this.getSnapshot();
    this.setState(this.#snapshot(activeView, selection));
  }

  #snapshot(activeView: DiagramView, selection: readonly string[]): EditorSnapshot {
    return snapshot(
      this.#history,
      this.#save,
      this.#export,
      this.#layoutStatus,
      this.#fitRequest,
      this.#pasteRefused,
      activeView,
      selection,
    );
  }

  /** Publie un changement validé du projet et planifie son enregistrement automatique. */
  #changed(activeView: DiagramView, selection: readonly string[]): void {
    this.#pasteRefused = false;
    this.setState(this.#snapshot(activeView, selection));
    this.#cancelScheduledSave?.();
    this.#cancelScheduledSave = this.#scheduler.schedule(() => {
      this.#cancelScheduledSave = undefined;
      void this.save();
    });
  }

  #commit(changes: Partial<Elements>, movingId?: string): void {
    const project = this.getProject();
    const { activeView, selection } = this.getSnapshot();
    const diagram = { ...project[activeView], ...changes };
    this.#history.commit({ ...project, [activeView]: diagram }, movingId);
    this.#changed(activeView, selection);
  }

  #arrange(moves: Moves): void {
    this.#history.endMove();
    this.moveElements(moves);
    this.#history.endMove();
  }

  /** Ajoute des éléments à la vue active en une étape et les sélectionne. */
  #insert(added: Elements): void {
    const project = this.getProject();
    const { activeView } = this.getSnapshot();
    const { nodes, links, zones } = project[activeView];
    const diagram = {
      view: activeView,
      nodes: [...nodes, ...added.nodes],
      links: [...links, ...added.links],
      zones: withZoneParents([...zones, ...added.zones]),
    };
    this.#history.commit({ ...project, [activeView]: diagram });
    this.#changed(
      activeView,
      [...added.nodes, ...added.links, ...added.zones].map(({ id }) => id),
    );
  }

  #restore(): void {
    const { activeView, selection } = this.getSnapshot();
    const remaining = existingIds(this.getProject()[activeView], selection);
    this.#changed(activeView, remaining);
  }
}
