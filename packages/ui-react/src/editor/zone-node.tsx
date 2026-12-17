import type { EditorSnapshot } from '@asit/presenters';
import { NodeResizer, type Node, type NodeProps } from '@xyflow/react';
export type Zone = EditorSnapshot['zones'][number];
export type FlowZone = Node<
  { zone: Zone; resize?: (rect: Zone['rect'], done: boolean) => void },
  'zone'
>;
const icons = {
  site: 'M4 21V4H15V21M8 8H11M8 12H11M8 16H11M15 10H20V21H2',
  subnet: 'M8 3H16V9H8ZM12 9V12M5 15V12H19V15M2 15H8V21H2ZM16 15H22V21H16Z',
  dmz: 'M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6Z M12 6V17',
  cloud: 'M6 19a5 5 0 0 1-1-10 7 7 0 0 1 14 1 4.5 4.5 0 0 1-1 9Z',
  domain: 'M3 5H21V19H3Z M3 10H21',
};
export function ZoneIcon({ kind }: { kind: Zone['kind'] }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.7"
      strokeLinejoin="round"
    >
      <path d={icons[kind]} />
    </svg>
  );
}
export function ZoneNode({
  data: { zone, resize },
  selected,
}: Pick<NodeProps<FlowZone>, 'data' | 'selected'>) {
  return (
    <>
      <NodeResizer
        nodeId={zone.id}
        isVisible={selected}
        minWidth={192}
        minHeight={96}
        onResize={(_, rect) => resize?.(rect, false)}
        onResizeEnd={(_, rect) => resize?.(rect, true)}
      />
      <div className={`zone zone-${zone.kind}`}>
        <header>
          <ZoneIcon kind={zone.kind} />
          <strong>{zone.label}</strong>
          {zone.vlanId !== undefined && <span>VLAN {zone.vlanId}</span>}
          {zone.cidr && <span>{zone.cidr}</span>}
        </header>
      </div>
    </>
  );
}
