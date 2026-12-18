import type { EditorSnapshot, EditorViewModel } from '@asit/presenters';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  getSmoothStepPath,
  useReactFlow,
  useUpdateNodeInternals,
  type ConnectionLineComponentProps,
  type InternalNode,
  type Node,
  type NodeProps,
  type XYPosition,
} from '@xyflow/react';
import { useEffect, useRef, useState } from 'react';
import { messages } from '../i18n/messages.fr';
import {
  anchorNear,
  anchorPoint,
  defaultAnchors,
  handlePositions,
  type NodeAnchor,
} from './anchor-geometry';
import { NodeCard, type DiagramNode } from './node-card';
import { PalettePanel, dragType, zoneKinds } from './palette-panel';
import { LinkEdge, type FlowLink } from './link-edge';
import { ZoneNode, type FlowZone, type Zone } from './zone-node';

type Card = Node<{ node: DiagramNode }, 'card'>;
type FlowNode = Card | FlowZone;
const grid = 16;
const width = 12 * grid;
const height = 4 * grid;
const size = { width, height };
// Relâché à moins de cette distance de son nœud, un point de connexion est déplacé au lieu de créer un lien.
const anchorMargin = 24;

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
  const source = node.sourceAnchor ?? defaultAnchors.source;
  const target = node.targetAnchor ?? defaultAnchors.target;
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
    const point = anchorPoint(anchor, size);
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
type Props = { editor: EditorViewModel; state: EditorSnapshot };
export function DiagramCanvas(props: Props) {
  return (
    <ReactFlowProvider>
      <Workspace {...props} />
    </ReactFlowProvider>
  );
}
function Workspace({ editor, state }: Props) {
  const canvas = useRef<HTMLElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();
  const [drag, setDrag] = useState<FlowNode>();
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
  const zones: FlowZone[] = state.zones.map((zone) => {
    const rect = resize?.id === zone.id ? resize.rect : zone.rect;
    return {
      id: zone.id,
      type: 'zone',
      connectable: false,
      zIndex: -1,
      selected: state.selection.includes(zone.id),
      ariaLabel: zone.label,
      ariaRole: 'group',
      position: drag?.id === zone.id ? drag.position : { x: rect.x, y: rect.y },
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
  });
  const edges: FlowLink[] = state.links.map((link) => ({
    id: link.id,
    type: 'link',
    source: link.from,
    target: link.to,
    selected: state.selection.includes(link.id),
    markerStart: arrow,
    markerEnd: arrow,
    data: {
      link,
      missingProtocol: state.completeness.linksWithoutProtocol.includes(link.id),
      missingDirection: state.completeness.linksWithoutDirection.includes(link.id),
    },
  }));
  const nodes: Card[] = state.nodes.map((node) => ({
    zIndex: 1,
    id: node.id,
    type: 'card',
    width,
    height,
    data: { node },
    position:
      drag?.id === node.id
        ? drag.position
        : { x: node.position.x - width / 2, y: node.position.y - height / 2 },
    selected: state.selection.includes(node.id),
    ariaLabel: node.label,
    ariaRole: 'group',
  }));
  function move(id: string, position: XYPosition) {
    const zone = state.zones.find((z) => z.id === id);
    if (zone) editor.moveZone(id, { ...zone.rect, ...position });
    else editor.moveNode(id, centerOf(position));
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
          onEdgesChange={(changes) => {
            for (const change of changes)
              if (change.type === 'select' && change.selected) editor.select([change.id]);
          }}
          onPaneClick={() => editor.select([])}
          nodeTypes={nodeTypes}
          nodeDragThreshold={0}
          snapToGrid
          snapGrid={[grid, grid]}
          deleteKeyCode={null}
          multiSelectionKeyCode={null}
          ariaLabelConfig={messages.flow}
          onNodesChange={(changes) => {
            for (const change of changes) {
              if (change.type === 'select' && change.selected) editor.select([change.id]);
              if (
                change.type === 'position' &&
                change.position &&
                change.dragging === undefined &&
                ![...changes].some((c) => c.type === 'dimensions')
              )
                move(change.id, change.position);
            }
          }}
          onNodeDragStart={(_, node) => editor.select([node.id])}
          onNodeDrag={(_, node) => setDrag(node)}
          onNodeDragStop={(_, node) => {
            setDrag(undefined);
            move(node.id, node.position);
          }}
        >
          <Background gap={grid} size={1.2} />
          <Controls showInteractive={false} />
          <MiniMap pannable zoomable nodeColor="var(--color-accent)" position="bottom-right" />
        </ReactFlow>
      </section>
    </>
  );
}
