import type { EditorSnapshot } from '@asit/presenters';
import { BaseEdge, getSmoothStepPath, type Edge, type EdgeProps } from '@xyflow/react';
import { messages } from '../i18n/messages.fr';
export type FlowLink = Edge<
  {
    link: EditorSnapshot['links'][number];
    missingProtocol: boolean;
    missingDirection: boolean;
  },
  'link'
>;
type Props = Pick<
  EdgeProps<FlowLink>,
  | 'sourceX'
  | 'sourceY'
  | 'targetX'
  | 'targetY'
  | 'sourcePosition'
  | 'targetPosition'
  | 'markerStart'
  | 'markerEnd'
  | 'data'
>;
/** Information obligatoire absente : icône d'alerte et texte (jamais la couleur seule). */
export function Missing({ text }: { text: string }) {
  return (
    <span className="missing">
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        stroke="currentColor"
        fill="none"
      >
        <path d="M8 1 15 14H1Z M8 6V10 M8 11V12" />
      </svg>
      {text}
    </span>
  );
}
export function LinkEdge({ data, markerStart, markerEnd, ...coords }: Props) {
  if (!data) return null;
  const { link, missingProtocol, missingDirection } = data;
  const [path, x, y] = getSmoothStepPath(coords);
  const address = [link.protocol, link.port].filter((v) => v !== undefined && v !== '').join(':');
  return (
    <>
      <BaseEdge
        path={path}
        {...(link.direction === 'both' && markerStart ? { markerStart } : {})}
        {...(link.direction !== 'none' && markerEnd ? { markerEnd } : {})}
        style={{
          strokeWidth: link.style === 'thick' ? 5 : 2,
          strokeDasharray: link.style === 'dashed' ? '5 5' : undefined,
        }}
      />
      <foreignObject x={x - 180} y={y - 16} width={360} height={32} className="link-label">
        <span>
          {missingProtocol ? <Missing text={messages.missingProtocol} /> : address}
          {missingDirection && <Missing text={messages.missingDirection} />}
        </span>
      </foreignObject>
    </>
  );
}
