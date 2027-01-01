import type { Alignment, Axis, EditorSnapshot, EditorViewModel } from '@asit/presenters';
import { messages } from '../i18n/messages.fr';

const alignments: readonly (readonly [Alignment, string])[] = [
  ['left', 'M4 3V21M8 8H20M8 16H15'],
  ['center', 'M12 3V21M4 8H20M7 16H17'],
  ['right', 'M20 3V21M4 8H16M9 16H16'],
  ['top', 'M3 4H21M8 8V20M16 8V15'],
  ['middle', 'M3 12H21M8 4V20M16 7V17'],
  ['bottom', 'M3 20H21M8 4V16M16 9V16'],
];
const distributions: readonly (readonly [Axis, string])[] = [
  ['x', 'M4 3V21M20 3V21M12 7V17'],
  ['y', 'M3 4H21M3 20H21M7 12H17'],
];

function Action({
  label,
  path,
  ...props
}: {
  label: string;
  path: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button aria-label={label} title={label} {...props}>
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d={path} />
      </svg>
    </button>
  );
}

/** Alignement et répartition d'une sélection de plusieurs éléments. */
export function ArrangePanel({
  state,
  editor,
}: {
  state: EditorSnapshot;
  editor: EditorViewModel;
}) {
  const text = messages.arrange;
  return (
    <>
      <h4 id="arrange-align">{text.align}</h4>
      <div className="arrange" role="group" aria-labelledby="arrange-align">
        {alignments.map(([alignment, path]) => (
          <Action
            key={alignment}
            label={text.alignments[alignment]}
            path={path}
            disabled={!state.canAlign}
            onClick={() => editor.alignSelection(alignment)}
          />
        ))}
      </div>
      <h4 id="arrange-distribute">{text.distribute}</h4>
      <div className="arrange" role="group" aria-labelledby="arrange-distribute">
        {distributions.map(([axis, path]) => (
          <Action
            key={axis}
            label={text.distributions[axis]}
            path={path}
            disabled={!state.canDistribute}
            onClick={() => editor.distributeSelection(axis)}
          />
        ))}
      </div>
      {!state.canDistribute && <p>{text.distributeHint}</p>}
    </>
  );
}
