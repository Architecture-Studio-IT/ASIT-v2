import type { IdGenerator } from '@asit/application';
import {
  err,
  nodeTypesOf,
  ok,
  type Diagram,
  type DiagramNode,
  type DiagramView,
  type NodeType,
  type Point,
  type Project,
  type Result,
} from '@asit/domain';
import { ViewModel } from '../core/view-model';
import { EditorHistory } from './editor-history';

export interface EditorSnapshot extends Pick<Diagram, 'nodes' | 'links' | 'zones'> {
  readonly activeView: DiagramView;
  readonly selection: readonly string[];
  readonly palette: readonly NodeType[];
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly dirty: boolean;
}

export type NodePatch = Partial<
  Pick<DiagramNode, 'label' | 'ip' | 'model' | 'technology' | 'notes'>
>;

function snapshot(
  history: EditorHistory,
  saved: Project,
  activeView: DiagramView,
  selection: readonly string[],
): EditorSnapshot {
  const { nodes, links, zones } = history.project[activeView];
  return {
    activeView,
    nodes,
    links,
    zones,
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

  addNode(type: NodeType, position: Point): Result<string, 'NODE_TYPE_NOT_IN_VIEW'> {
    this.#history.endMove();
    const { nodes, palette } = this.getSnapshot();
    if (!palette.includes(type)) return err('NODE_TYPE_NOT_IN_VIEW');
    const id = this.#ids.next();
    this.#commitNodes([...nodes, { id, type, label: type, position: { ...position } }]);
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
    this.#commitNodes(nodes.with(index, { ...node, position: { ...position } }), id);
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
    if (changed) this.#commitNodes(nodes.with(index, updated));
  }

  select(ids: readonly string[]): void {
    this.#history.endMove();
    const state = this.getSnapshot();
    const available = new Set(state.nodes.map((node) => node.id));
    const selection = [...new Set(ids)].filter((id) => available.has(id));
    this.setState({ ...state, selection });
  }

  deleteSelection(): void {
    this.#history.endMove();
    const { activeView, nodes, links, selection } = this.getSnapshot();
    if (!selection.length) return;
    const removed = new Set(selection);
    const project = this.getProject();
    const diagram = {
      ...project[activeView],
      nodes: nodes.filter(({ id }) => !removed.has(id)),
      links: links.filter(({ from, to }) => !removed.has(from) && !removed.has(to)),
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

  #commitNodes(nodes: readonly DiagramNode[], movingId?: string): void {
    const project = this.getProject();
    const { activeView, selection } = this.getSnapshot();
    const diagram = { ...project[activeView], nodes };
    this.#history.commit({ ...project, [activeView]: diagram }, movingId);
    this.setState(snapshot(this.#history, this.#saved, activeView, selection));
  }

  #restore(): void {
    const { activeView, selection } = this.getSnapshot();
    const nodes = this.getProject()[activeView].nodes;
    const remaining = selection.filter((id) => nodes.some((node) => node.id === id));
    this.setState(snapshot(this.#history, this.#saved, activeView, remaining));
  }
}
