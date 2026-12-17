import { NODE_SYMBOLS } from '@asit/design-tokens';
import type { EditorSnapshot } from '@asit/presenters';
import { messages } from '../i18n/messages.fr';
export type DiagramNode = EditorSnapshot['nodes'][number];
export function SymbolIcon({ type }: { type: DiagramNode['type'] }) {
  const { shape, icon } = NODE_SYMBOLS[type];
  return (
    <svg
      className="symbol"
      viewBox="0 0 36 36"
      aria-hidden="true"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={shape} fill="currentColor" fillOpacity=".07" />
      <path d={icon} transform="translate(6 6)" strokeWidth="1.7" fill="none" />
    </svg>
  );
}
export function NodeCard({ node }: { node: DiagramNode }) {
  return (
    <div className="node-card">
      <SymbolIcon type={node.type} />
      <div>
        <strong title={node.label}>{node.label}</strong>
        <small>{messages.types[node.type]}</small>
      </div>
    </div>
  );
}
