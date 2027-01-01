import { useEffect, useRef } from 'react';
import { messages } from '../i18n/messages.fr';
import { chordLabel, shortcuts } from './shortcuts';

/** Fenêtre d'aide : les raccourcis du clavier, puis les gestes du canevas. */
export function ShortcutsHelp({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const text = messages.shortcuts;
  return (
    <dialog ref={dialog} className="shortcuts-help" aria-labelledby="shortcuts" onClose={onClose}>
      <h2 id="shortcuts">{text.title}</h2>
      <dl>
        {shortcuts.map(({ id, chords }) => (
          <div key={id}>
            <dt>{text.actions[id]}</dt>
            <dd>
              {chords.map((chord) => (
                <kbd key={chordLabel(chord)}>{chordLabel(chord)}</kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <h3>{text.canvasTitle}</h3>
      <dl>
        {text.gestures.map(([action, gesture]) => (
          <div key={action}>
            <dt>{action}</dt>
            <dd>{gesture}</dd>
          </div>
        ))}
      </dl>
      <button onClick={() => dialog.current?.close()}>{text.close}</button>
    </dialog>
  );
}
