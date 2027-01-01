import type { EditorViewModel } from '@asit/presenters';
import { useEffect, useRef } from 'react';
import { messages } from '../i18n/messages.fr';

interface Chord {
  /** Valeur de `KeyboardEvent.key` en minuscules : le caractère produit, quelle que soit la disposition du clavier. */
  readonly key: string;
  /** Ctrl, ou Cmd sur macOS. */
  readonly ctrl?: boolean;
  /** Absent : Maj est indifférente. */
  readonly shift?: boolean;
}

export interface ShortcutContext {
  readonly editor: EditorViewModel;
  /** Centre visible du canevas, dans le repère du schéma. */
  readonly center: () => { x: number; y: number } | undefined;
  readonly openHelp: () => void;
}

interface Shortcut {
  readonly id: keyof typeof messages.shortcuts.actions;
  readonly chords: readonly Chord[];
  readonly run: (context: ShortcutContext) => void;
}

/** Seule source des raccourcis : le clavier et la fenêtre d'aide lisent cette liste. */
export const shortcuts: readonly Shortcut[] = [
  {
    id: 'copy',
    chords: [{ key: 'c', ctrl: true, shift: false }],
    run: ({ editor }) => void editor.copySelection(),
  },
  {
    id: 'cut',
    chords: [{ key: 'x', ctrl: true, shift: false }],
    run: ({ editor }) => editor.cutSelection(),
  },
  {
    id: 'paste',
    chords: [{ key: 'v', ctrl: true, shift: false }],
    run: ({ editor, center }) => void editor.paste(center()),
  },
  {
    id: 'duplicate',
    chords: [{ key: 'd', ctrl: true, shift: false }],
    run: ({ editor }) => editor.duplicateSelection(),
  },
  {
    id: 'selectAll',
    chords: [{ key: 'a', ctrl: true, shift: false }],
    run: ({ editor }) => editor.selectAll(),
  },
  { id: 'deselect', chords: [{ key: 'escape' }], run: ({ editor }) => editor.select([]) },
  { id: 'remove', chords: [{ key: 'delete' }], run: ({ editor }) => editor.deleteSelection() },
  {
    id: 'undo',
    chords: [{ key: 'z', ctrl: true, shift: false }],
    run: ({ editor }) => editor.undo(),
  },
  {
    id: 'redo',
    chords: [
      { key: 'y', ctrl: true, shift: false },
      { key: 'z', ctrl: true, shift: true },
    ],
    run: ({ editor }) => editor.redo(),
  },
  {
    id: 'save',
    chords: [{ key: 's', ctrl: true, shift: false }],
    run: ({ editor }) => void editor.save(),
  },
  { id: 'help', chords: [{ key: '?' }], run: ({ openHelp }) => openHelp() },
];

/** « Ctrl + Maj + Z » */
export const chordLabel = ({ key, ctrl, shift }: Chord): string => {
  const names: Readonly<Record<string, string>> = messages.shortcuts.keys;
  return [
    ctrl && messages.shortcuts.keys.ctrl,
    shift && messages.shortcuts.keys.shift,
    names[key] ?? key.toUpperCase(),
  ]
    .filter(Boolean)
    .join(' + ');
};

type KeyPress = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>;

export const findShortcut = (event: KeyPress): Shortcut | undefined =>
  shortcuts.find(({ chords }) =>
    chords.some(
      ({ key, ctrl = false, shift }) =>
        event.key.toLowerCase() === key &&
        (event.ctrlKey || event.metaKey) === ctrl &&
        !event.altKey &&
        (shift === undefined || event.shiftKey === shift),
    ),
  );

const isEditable = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches('input, textarea, select'));

/**
 * Écoute le document : après un clic sur le fond du canevas ou un « couper », plus aucun élément n'a le focus.
 * Inactif dans un champ de saisie, qui garde tous ses raccourcis, et quand `enabled` est faux.
 */
export function useShortcuts(context: ShortcutContext, enabled: boolean): void {
  const latest = useRef(context);
  useEffect(() => {
    latest.current = context;
  });
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isEditable(event.target)) return;
      const shortcut = findShortcut(event);
      if (!shortcut) return;
      // Sans ceci, le navigateur ajouterait un favori (Ctrl + D) ou enregistrerait la page (Ctrl + S).
      event.preventDefault();
      shortcut.run(latest.current);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
