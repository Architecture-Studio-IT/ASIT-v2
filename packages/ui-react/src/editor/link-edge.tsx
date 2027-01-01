import type { EditorSnapshot, LinkPath } from '@asit/presenters';
import { BaseEdge, type Edge, type EdgeProps } from '@xyflow/react';
import type { PointerEvent } from 'react';
import { messages } from '../i18n/messages.fr';
export type FlowLink = Edge<
  {
    link: EditorSnapshot['links'][number];
    /** Tracé commun à l'éditeur et à l'export ; absent si une carte manque. */
    path: LinkPath | undefined;
    missingProtocol: boolean;
    missingDirection: boolean;
    /** Présent quand le lien est seul sélectionné : glisser le tracé ajoute un point de passage. */
    onGrab?: ((event: PointerEvent) => void) | undefined;
  },
  'link'
>;
type Props = Pick<EdgeProps<FlowLink>, 'markerStart' | 'markerEnd' | 'data'>;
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
export function LinkEdge({ data, markerStart, markerEnd }: Props) {
  if (!data?.path) return null;
  const { link, missingProtocol, missingDirection, onGrab } = data;
  const {
    path,
    label: { x, y },
  } = data.path;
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
      {onGrab && <path className="link-grab nopan" d={path} onPointerDown={onGrab} />}
      <foreignObject x={x - 180} y={y - 16} width={360} height={32} className="link-label">
        {/* Sur un lien court, l'étiquette couvre presque tout le tracé : elle sert aussi de prise. */}
        <span {...(onGrab && { className: 'nopan', onPointerDown: onGrab })}>
          {missingProtocol ? <Missing text={messages.missingProtocol} /> : address}
          {missingDirection && <Missing text={messages.missingDirection} />}
        </span>
      </foreignObject>
    </>
  );
}
