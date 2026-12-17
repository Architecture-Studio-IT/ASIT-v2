import type { EditorSnapshot } from '@asit/presenters';
import { messages } from '../i18n/messages.fr';
import { SymbolIcon } from './node-card';
export const dragType = 'application/x-asit-node';
type Palette = EditorSnapshot['palette'];
export function PalettePanel({
  palette,
  onAdd,
}: {
  palette: Palette;
  onAdd: (type: Palette[number]) => void;
}) {
  return (
    <section className="palette" aria-label={messages.palette}>
      <h3>{messages.palette}</h3>
      <div>
        {palette.map((type) => (
          <button
            key={type}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'copy';
              e.dataTransfer.setData(dragType, type);
            }}
            onClick={() => onAdd(type)}
          >
            <SymbolIcon type={type} />
            {messages.types[type]}
            <svg width="12" height="18" fill="currentColor" aria-hidden="true">
              {[4, 9, 14].map((y) => (
                <g key={y}>
                  <circle cx="3" cy={y} r="1.2" />
                  <circle cx="8" cy={y} r="1.2" />
                </g>
              ))}
            </svg>
          </button>
        ))}
      </div>
      <p>{messages.hint}</p>
    </section>
  );
}
