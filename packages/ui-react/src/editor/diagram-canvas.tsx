import type { EditorSnapshot, EditorViewModel } from '@asit/presenters';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Node,
  type NodeProps,
  type XYPosition,
} from '@xyflow/react';
import { useRef, useState } from 'react';
import { messages } from '../i18n/messages.fr';
import { NodeCard, type DiagramNode } from './node-card';
import { PalettePanel, dragType } from './palette-panel';

type FlowNode = Node<{ node: DiagramNode }, 'card'>;
const nodeTypes = { card: ({ data }: NodeProps<FlowNode>) => <NodeCard node={data.node} /> };
const grid = 16;
const width = 12 * grid;
const height = 4 * grid;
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
  const { screenToFlowPosition } = useReactFlow();
  const [drag, setDrag] = useState<FlowNode>();
  const nodes: FlowNode[] = state.nodes.map((node) => ({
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
  function add(type: DiagramNode['type'], drop?: XYPosition) {
    const bounds = canvas.current?.getBoundingClientRect();
    if (!bounds) return;
    const center = screenToFlowPosition(
      drop ?? { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 },
      { snapToGrid: true },
    );
    let position = center;
    // Au clic seulement, laisser la place aux cartes déjà au centre.
    for (
      let step = 1;
      !drop &&
      state.nodes.some(
        (n) =>
          Math.abs(n.position.x - position.x) < width && Math.abs(n.position.y - position.y) < 80,
      );
      step++
    ) {
      position = { x: center.x, y: center.y + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * 96 };
    }
    const added = editor.addNode(type, position, messages.types[type]);
    if (added.ok) editor.select([added.value]);
  }
  return (
    <>
      <PalettePanel palette={state.palette} onAdd={(type) => add(type)} />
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
          const type = state.palette.find((t) => t === key);
          if (type) add(type, { x: e.clientX, y: e.clientY });
        }}
      >
        <ReactFlow<FlowNode>
          nodes={nodes}
          nodeTypes={nodeTypes}
          nodeDragThreshold={0}
          snapToGrid
          snapGrid={[grid, grid]}
          deleteKeyCode={null}
          multiSelectionKeyCode={null}
          nodesConnectable={false}
          ariaLabelConfig={messages.flow}
          onNodesChange={(changes) => {
            for (const change of changes) {
              if (change.type === 'select') editor.select(change.selected ? [change.id] : []);
              if (change.type === 'position' && change.position && change.dragging === undefined)
                editor.moveNode(change.id, centerOf(change.position));
            }
          }}
          onNodeDragStart={(_, node) => editor.select([node.id])}
          onNodeDrag={(_, node) => setDrag(node)}
          onNodeDragStop={(_, node) => {
            setDrag(undefined);
            editor.moveNode(node.id, centerOf(node.position));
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
