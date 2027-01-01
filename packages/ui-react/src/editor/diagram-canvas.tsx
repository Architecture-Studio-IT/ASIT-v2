import {
  anchorPoint,
  DEFAULT_ANCHORS,
  linkPath,
  linksAfterMove,
  NODE_SIZE,
  waypointIndexAt,
  type EditorSnapshot,
  type EditorViewModel,
  type Guide,
} from '@asit/presenters';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  ViewportPortal,
  getSmoothStepPath,
  useKeyPress,
  useReactFlow,
  useUpdateNodeInternals,
  type ConnectionLineComponentProps,
  type EdgeChange,
  type InternalNode,
  type Node,
  type NodeChange,
  type NodeProps,
  type XYPosition,
} from '@xyflow/react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { messages } from '../i18n/messages.fr';
import { anchorNear, handlePositions, type NodeAnchor } from './anchor-geometry';
import { NodeCard, type DiagramNode } from './node-card';
import { PalettePanel, dragType, zoneKinds } from './palette-panel';
import { LinkEdge, type FlowLink } from './link-edge';
import { useShortcuts } from './shortcuts';
import { WaypointHandles } from './waypoint-handles';
import { ZoneNode, type FlowZone, type Zone } from './zone-node';

type Card = Node<{ node: DiagramNode }, 'card'>;
type FlowNode = Card | FlowZone;
const grid = 16;
const size = NODE_SIZE;
const { width, height } = size;
// Relâché à moins de cette distance de son nœud, un point de connexion est déplacé au lieu de créer un lien.
const anchorMargin = 24;
// En dessous de cette distance à l'écran, appuyer sur un lien reste un clic et n'ajoute pas de point de passage.
const grabDistance = 4;

function AnchorHandle({ type, anchor }: { type: 'source' | 'target'; anchor: NodeAnchor }) {
  const along = `${anchor.offset * 100}%`;
  const horizontal = anchor.side === 'top' || anchor.side === 'bottom';
  return (
    <Handle
      type={type}
      position={handlePositions[anchor.side]}
      style={horizontal ? { left: along } : { top: along }}
      title={messages.anchorHint}
    />
  );
}

function CardNode({ id, data: { node } }: NodeProps<Card>) {
  const updateNodeInternals = useUpdateNodeInternals();
  const source = node.sourceAnchor ?? DEFAULT_ANCHORS.source;
  const target = node.targetAnchor ?? DEFAULT_ANCHORS.target;
  const placement = `${source.side}:${source.offset}|${target.side}:${target.offset}`;
  const measured = useRef(placement);
  // React Flow ne remesure les points de connexion qu'à la demande : les liens suivent ainsi le point déplacé.
  // Jamais au montage : une mesure carte par carte déclencherait le cadrage d'ouverture sur la seule première carte.
  useEffect(() => {
    if (measured.current === placement) return;
    measured.current = placement;
    updateNodeInternals(id);
  }, [id, placement, updateNodeInternals]);
  return (
    <>
      <AnchorHandle type="target" anchor={target} />
      <NodeCard node={node} />
      <AnchorHandle type="source" anchor={source} />
    </>
  );
}

/** Ancrage visé sur le contour de `node` pour un point du canevas, s'il est assez proche. */
function anchorOn(node: InternalNode, { x, y }: XYPosition) {
  const origin = node.internals.positionAbsolute;
  return anchorNear({ x: x - origin.x, y: y - origin.y }, size, anchorMargin, grid);
}

/** Près de son nœud, montre où le point de connexion sera posé ; ailleurs, le lien en cours. */
function ConnectionLine({
  fromNode,
  fromX,
  fromY,
  fromPosition,
  toX,
  toY,
  toPosition,
}: ConnectionLineComponentProps<FlowNode>) {
  const anchor = fromNode.type === 'card' ? anchorOn(fromNode, { x: toX, y: toY }) : undefined;
  if (anchor) {
    const origin = fromNode.internals.positionAbsolute;
    const point = anchorPoint(anchor);
    return (
      <circle className="anchor-ghost" cx={origin.x + point.x} cy={origin.y + point.y} r={6} />
    );
  }
  const [path] = getSmoothStepPath({
    sourceX: fromX,
    sourceY: fromY,
    sourcePosition: fromPosition,
    targetX: toX,
    targetY: toY,
    targetPosition: toPosition,
  });
  return <path className="react-flow__connection-path" d={path} fill="none" />;
}

const nodeTypes = { zone: ZoneNode, card: CardNode };
const edgeTypes = { link: LinkEdge };
const arrow = { type: MarkerType.ArrowClosed, color: '#415875', width: 8, height: 8 };
const fitViewOptions = { maxZoom: 1 };
// Assez bas pour cadrer un schéma disposé de gauche à droite (l'exemple réseau fait ~3 300 px de large).
const minZoom = 0.1;
// DEC-0050 : le modèle stocke le centre, React Flow déplace le coin supérieur gauche.
const centerOf = ({ x, y }: XYPosition) => ({ x: x + width / 2, y: y + height / 2 });
const cornerOf = ({ x, y }: XYPosition) => ({ x: x - width / 2, y: y - height / 2 });
type Link = EditorSnapshot['links'][number];
type Positions = Readonly<Record<string, XYPosition>>;

/** Lignes-guides du déplacement en cours ; la même information est donnée par la position, d'où `aria-hidden`. */
function Guides({ guides }: { guides: readonly Guide[] }) {
  return (
    <ViewportPortal>
      <svg className="guides" aria-hidden="true">
        {guides.map(({ axis, at, from, to }) =>
          axis === 'x' ? (
            <line key={`x${at}`} x1={at} x2={at} y1={from} y2={to} />
          ) : (
            <line key={`y${at}`} x1={from} x2={to} y1={at} y2={at} />
          ),
        )}
      </svg>
    </ViewportPortal>
  );
}
// Ctrl (ou Cmd) et Maj ajoutent à la sélection ou en retirent ; Maj + glisser sur le fond trace un cadre.
const multiSelectionKeys = ['Control', 'Meta', 'Shift'];
type Props = {
  editor: EditorViewModel;
  state: EditorSnapshot;
  shortcutsEnabled: boolean;
  onHelp: () => void;
};
export function DiagramCanvas(props: Props) {
  return (
    <ReactFlowProvider>
      <Workspace {...props} />
    </ReactFlowProvider>
  );
}
function Workspace({ editor, state, shortcutsEnabled, onHelp }: Props) {
  const canvas = useRef<HTMLElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();
  const [drag, setDrag] = useState<{ moves: Positions; guides: readonly Guide[] }>();
  /** Point de passage en cours de déplacement : rien n'est enregistré avant le relâchement. */
  const [bend, setBend] = useState<{ id: string; waypoints: readonly XYPosition[] }>();
  const [newWaypoint, setNewWaypoint] = useState<{ id: string; index: number }>();
  const [resize, setResize] = useState<{ id: string; rect: Zone['rect'] }>();
  // Un projet rouvert (dont l'exemple) est cadré à l'ouverture ; un schéma vide garde la vue par défaut.
  const [fitOnOpen] = useState(() => state.nodes.length + state.zones.length > 0);
  // Après une disposition automatique (MVP-016), React Flow recadre une fois les nouvelles positions appliquées.
  const fitRequest = useRef(state.fitRequest);
  useEffect(() => {
    if (state.fitRequest === fitRequest.current) return;
    fitRequest.current = state.fitRequest;
    void fitView(fitViewOptions);
  }, [state.fitRequest, fitView]);
  // Le cadre ne part que du fond : la touche de React Flow le démarrerait aussi sur un élément (Maj + clic).
  const framing = useKeyPress('Shift');
  function visibleCenter() {
    const bounds = canvas.current?.getBoundingClientRect();
    if (!bounds) return undefined;
    return screenToFlowPosition({
      x: bounds.left + bounds.width / 2,
      y: bounds.top + bounds.height / 2,
    });
  }
  useShortcuts({ editor, center: visibleCenter, openHelp: onHelp }, shortcutsEnabled);
  // Mêmes objets tant que rien ne change : sinon React Flow remesure les cartes et retire les liens le temps d'une image.
  const zones = useMemo(
    () =>
      state.zones.map((zone): FlowZone => {
        const rect = resize?.id === zone.id ? resize.rect : zone.rect;
        return {
          id: zone.id,
          type: 'zone',
          connectable: false,
          zIndex: -1,
          selected: state.selection.includes(zone.id),
          ariaLabel: zone.label,
          ariaRole: 'group',
          position: drag?.moves[zone.id] ?? { x: rect.x, y: rect.y },
          width: rect.width,
          height: rect.height,
          data: {
            zone,
            resize: ({ x, y, width, height }, done) => {
              const bounds = { x, y, width, height };
              if (done) {
                setResize(undefined);
                editor.moveZone(zone.id, bounds);
              } else setResize({ id: zone.id, rect: bounds });
            },
          },
        };
      }),
    [state.zones, state.selection, drag, resize, editor],
  );
  // Pendant un déplacement, le tracé suit la position affichée des cartes.
  const shown = new Map(
    state.nodes.map((node) => [
      node.id,
      { ...node, position: drag?.moves[node.id] ?? node.position },
    ]),
  );
  const links = drag ? linksAfterMove(state.links, state.nodes, drag.moves) : state.links;
  /** Suit le pointeur depuis une poignée (`index`) ou depuis le tracé, où un nouveau point est alors inséré. */
  function grabLink(link: Link, event: ReactPointerEvent, index?: number) {
    if (event.button !== 0) return;
    const from = shown.get(link.from);
    const to = shown.get(link.to);
    if (!from || !to) return;
    const origin = { x: event.clientX, y: event.clientY };
    const at = index ?? waypointIndexAt(link, from, to, screenToFlowPosition(origin));
    const waypoints = link.waypoints ?? [];
    let point: XYPosition | undefined;
    const gesture = new AbortController();
    const stop = () => {
      gesture.abort();
      setBend(undefined);
    };
    const { signal } = gesture;
    const follow = ({ clientX: x, clientY: y }: PointerEvent) => {
      if (!point && Math.hypot(x - origin.x, y - origin.y) < grabDistance) return;
      point = screenToFlowPosition({ x, y }, { snapToGrid: true });
    };
    window.addEventListener(
      'pointermove',
      (moved) => {
        follow(moved);
        if (!point) return;
        setBend({
          id: link.id,
          waypoints: waypoints.toSpliced(at, index === undefined ? 0 : 1, point),
        });
      },
      { signal },
    );
    window.addEventListener('pointercancel', stop, { signal });
    window.addEventListener(
      'pointerup',
      (released) => {
        // Les derniers déplacements peuvent ne pas avoir été transmis : la position du relâchement fait foi.
        follow(released);
        stop();
        if (!point) return;
        // Chaque glisser est une étape annulable distincte. Pas avant : un rendu dès l'appui ferait disparaître le lien un
        // instant, et la vue se déplacerait à la place du point.
        editor.select([link.id]);
        if (index === undefined) {
          editor.addWaypoint(link.id, at, point);
          setNewWaypoint({ id: link.id, index: at });
        } else editor.moveWaypoint(link.id, index, point);
      },
      { signal },
    );
  }
  const selectedLink =
    state.selection.length === 1 ? links.find((link) => link.id === state.selection[0]) : undefined;
  const pathOf = (link: Link) => {
    const from = shown.get(link.from);
    const to = shown.get(link.to);
    return from && to ? linkPath(link, from, to) : undefined;
  };
  const bent = (link: Link): Link =>
    bend?.id === link.id ? { ...link, waypoints: bend.waypoints } : link;
  const edges: FlowLink[] = links.map(bent).map((link) => ({
    id: link.id,
    type: 'link',
    source: link.from,
    target: link.to,
    selected: state.selection.includes(link.id),
    markerStart: arrow,
    markerEnd: arrow,
    data: {
      link,
      path: pathOf(link),
      onGrab: link.id === selectedLink?.id ? (event) => grabLink(link, event) : undefined,
      missingProtocol: state.completeness.linksWithoutProtocol.includes(link.id),
      missingDirection: state.completeness.linksWithoutDirection.includes(link.id),
    },
  }));
  const nodes = useMemo(
    () =>
      state.nodes.map((node): Card => ({
        zIndex: 1,
        id: node.id,
        type: 'card',
        width,
        height,
        data: { node },
        position: cornerOf(drag?.moves[node.id] ?? node.position),
        selected: state.selection.includes(node.id),
        ariaLabel: node.label,
        ariaRole: 'group',
      })),
    [state.nodes, state.selection, drag],
  );
  /** Positions de React Flow (coins) converties dans le repère du modèle. */
  function movesOf(moved: readonly { id: string; position: XYPosition }[]): Positions {
    const isZone = (id: string) => state.zones.some((zone) => zone.id === id);
    return Object.fromEntries(
      moved.map(({ id, position }) => [id, isZone(id) ? position : centerOf(position)]),
    );
  }
  function drop(dragged: readonly FlowNode[]) {
    setDrag(undefined);
    // Un simple clic passe aussi par ici, sans déplacement : il ne doit rien ajuster.
    if (drag) editor.moveElements(editor.snapMoves(movesOf(dragged)).moves);
  }
  /** Applique les changements de sélection de React Flow, qui ne transmet que les différences. */
  function applySelection(changes: Iterable<NodeChange<FlowNode> | EdgeChange<FlowLink>>) {
    const current = editor.getSnapshot().selection;
    const next = new Set(current);
    for (const change of changes) {
      if (change.type !== 'select') continue;
      if (change.selected) next.add(change.id);
      else next.delete(change.id);
    }
    if (next.size !== current.length || current.some((id) => !next.has(id)))
      editor.select([...next]);
  }
  function add(type: DiagramNode['type'] | Zone['kind'], drop?: XYPosition) {
    const bounds = canvas.current?.getBoundingClientRect();
    if (!bounds) return;
    const center = screenToFlowPosition(
      drop ?? { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 },
      { snapToGrid: true },
    );
    const kind = zoneKinds[state.activeView].find((k) => k === type);
    if (kind) {
      const added = editor.addZone(kind, {
        x: center.x - 176,
        y: center.y - 112,
        width: 352,
        height: 224,
      });
      if (added.ok) {
        editor.updateZone(added.value, { label: messages.kinds[kind] });
        editor.select([added.value]);
      }
      return;
    }
    const nodeType = state.palette.find((t) => t === type);
    if (!nodeType) return;
    let position = center;
    // Au clic seulement, laisser la place aux cartes déjà au centre.
    for (
      let step = 1;
      !drop &&
      state.nodes.some(
        (n) =>
          Math.abs(n.position.x - position.x) < width && Math.abs(n.position.y - position.y) < 160,
      );
      step++
    ) {
      position = { x: center.x, y: center.y + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * 160 };
    }
    const added = editor.addNode(nodeType, position, messages.types[nodeType]);
    if (added.ok) editor.select([added.value]);
  }
  return (
    <>
      <PalettePanel
        palette={state.palette}
        kinds={zoneKinds[state.activeView]}
        onZone={add}
        onAdd={add}
      />
      <section
        className="canvas"
        ref={canvas}
        aria-label={messages.canvas}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }}
        onDrop={(e) => {
          e.preventDefault();
          const key = e.dataTransfer.getData(dragType);
          const type = [...state.palette, ...zoneKinds[state.activeView]].find((t) => t === key);
          if (type) add(type, { x: e.clientX, y: e.clientY });
        }}
      >
        <ReactFlow<FlowNode, FlowLink>
          nodes={[...zones, ...nodes]}
          edges={edges}
          edgeTypes={edgeTypes}
          fitView={fitOnOpen}
          fitViewOptions={fitViewOptions}
          minZoom={minZoom}
          elevateNodesOnSelect={false}
          // Un lien sélectionné reste sous les cartes : sa zone cliquable couvrirait leurs points de connexion.
          elevateEdgesOnSelect={false}
          onConnect={({ source, target }) => {
            const added = editor.connect(source, target);
            if (added.ok) editor.select([added.value]);
          }}
          isValidConnection={({ source, target }) => source !== target}
          connectionLineComponent={ConnectionLine}
          onConnectEnd={(event, { fromNode, fromHandle, toNode }) => {
            if (!fromNode || !fromHandle || fromNode.type !== 'card') return;
            if (toNode && toNode.id !== fromNode.id) return;
            const pointer = 'changedTouches' in event ? event.changedTouches[0] : event;
            if (!pointer) return;
            const drop = screenToFlowPosition({ x: pointer.clientX, y: pointer.clientY });
            const anchor = anchorOn(fromNode, drop);
            if (anchor) editor.moveAnchor(fromNode.id, fromHandle.type, anchor);
          }}
          onEdgesChange={applySelection}
          onPaneClick={() => editor.select([])}
          nodeTypes={nodeTypes}
          nodeDragThreshold={0}
          snapToGrid
          snapGrid={[grid, grid]}
          deleteKeyCode={null}
          multiSelectionKeyCode={multiSelectionKeys}
          selectionKeyCode={null}
          selectionOnDrag={framing}
          panOnDrag={!framing}
          ariaLabelConfig={messages.flow}
          onNodesChange={(changeset) => {
            const changes = [...changeset];
            applySelection(changes);
            // Déplacement au clavier seulement : la souris passe par `onNodeDragStop`, un redimensionnement par `moveZone`.
            if (drag || changes.some((change) => change.type === 'dimensions')) return;
            const moved = changes.flatMap((change) =>
              change.type === 'position' && change.position && !change.dragging
                ? [{ id: change.id, position: change.position }]
                : [],
            );
            if (moved.length) editor.moveElements(movesOf(moved));
          }}
          // React Flow a déjà transmis la sélection : chaque glisser ouvre seulement une nouvelle étape annulable.
          onNodeDragStart={() => editor.select(editor.getSnapshot().selection)}
          onNodeClick={(event, node) => {
            // Un simple clic dans une sélection multiple ne garde que l'élément cliqué.
            if (!event.ctrlKey && !event.metaKey && !event.shiftKey) editor.select([node.id]);
          }}
          onNodeDrag={(_, _node, dragged) => setDrag(editor.snapMoves(movesOf(dragged)))}
          onNodeDragStop={(_, _node, dragged) => drop(dragged)}
        >
          {selectedLink?.waypoints && !drag && (
            <WaypointHandles
              key={selectedLink.id}
              link={bent(selectedLink)}
              editor={editor}
              grid={grid}
              focused={newWaypoint?.id === selectedLink.id ? newWaypoint.index : undefined}
              onGrab={(index, event) => grabLink(selectedLink, event, index)}
            />
          )}
          {drag && <Guides guides={drag.guides} />}
          <Background gap={grid} size={1.2} />
          <Controls showInteractive={false} />
          <MiniMap pannable zoomable nodeColor="var(--color-accent)" position="bottom-right" />
        </ReactFlow>
      </section>
    </>
  );
}
