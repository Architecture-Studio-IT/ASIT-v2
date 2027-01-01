import { AppViewModel } from '@asit/presenters';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { fakeEditorPorts, InMemoryProjectRepository, ManualScheduler } from '../../../test-kit/src';
import { chordLabel, findShortcut, shortcuts, useShortcuts } from './shortcuts';
import { ShortcutsHelp } from './shortcuts-help';

beforeAll(() => {
  // jsdom n'implémente pas l'ouverture des <dialog>.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
});
afterEach(cleanup);

async function openEditor() {
  let id = 0;
  const app = new AppViewModel({
    platform: 'web',
    ids: { next: () => String(++id) },
    clock: { now: () => new Date(0) },
    repository: new InMemoryProjectRepository(),
    scheduler: new ManualScheduler(),
    ...fakeEditorPorts(),
  });
  await app.projects.create({ name: 'Test', author: '' });
  const editor = app.getSnapshot().editor;
  if (!editor) throw Error('Éditeur absent');
  editor.addNode('server', { x: 0, y: 0 });
  return editor;
}
type Editor = Awaited<ReturnType<typeof openEditor>>;
function Probe({ editor, enabled = true }: { editor: Editor; enabled?: boolean }) {
  useShortcuts({ editor, center: () => undefined, openHelp: vi.fn() }, enabled);
  return (
    <>
      <input aria-label="champ" />
      <textarea aria-label="texte" />
      <select aria-label="liste" />
    </>
  );
}
const press = (target: Element, key: string, init: KeyboardEventInit = {}) =>
  // `false` quand le comportement du navigateur a été empêché.
  fireEvent.keyDown(target, { key, ...init });

it('enchaîne les raccourcis sans élément actif', async () => {
  const editor = await openEditor();
  render(<Probe editor={editor} />);
  const ctrl = { ctrlKey: true };
  const count = () => editor.getSnapshot().nodes.length;
  expect(press(document.body, 'a', ctrl)).toBe(false);
  press(document.body, 'c', ctrl);
  press(document.body, 'v', ctrl);
  expect(count()).toBe(2);
  expect(press(document.body, 'd', { metaKey: true })).toBe(false);
  expect(count()).toBe(3);
  press(document.body, 'z', ctrl);
  expect(count()).toBe(2);
  press(document.body, 'Z', { ctrlKey: true, shiftKey: true });
  expect(count()).toBe(3);
  press(document.body, 'z', ctrl);
  press(document.body, 'y', ctrl);
  expect(count()).toBe(3);
  press(document.body, 'a', ctrl);
  press(document.body, 'x', ctrl);
  expect(count()).toBe(0);
  press(document.body, 'v', ctrl);
  expect(count()).toBe(3);
  press(document.body, 'a', ctrl);
  press(document.body, 'Escape');
  expect(editor.getSnapshot().selection).toEqual([]);
  press(document.body, 'a', ctrl);
  press(document.body, 'Delete');
  expect(count()).toBe(0);
  expect(press(document.body, 's', ctrl)).toBe(false);
});

it.each(['champ', 'texte', 'liste'])('laisse tous les raccourcis au champ « %s »', async (name) => {
  const editor = await openEditor();
  render(<Probe editor={editor} />);
  editor.selectAll();
  const before = editor.getSnapshot();
  for (const { chords } of shortcuts)
    for (const { key, ctrl, shift } of chords)
      expect(
        press(screen.getByLabelText(name), key, {
          ctrlKey: ctrl ?? false,
          shiftKey: shift ?? false,
        }),
      ).toBe(true);
  expect(editor.getSnapshot()).toBe(before);
});

it('est inactif quand la fenêtre d’aide est ouverte et ignore les autres combinaisons', async () => {
  const editor = await openEditor();
  const { rerender } = render(<Probe editor={editor} />);
  editor.selectAll();
  press(document.body, 'Delete', { ctrlKey: true });
  press(document.body, 'd');
  press(document.body, 'x', { ctrlKey: true, altKey: true });
  rerender(<Probe editor={editor} enabled={false} />);
  press(document.body, 'Delete');
  expect(editor.getSnapshot().nodes).toHaveLength(1);
});

it('liste exactement les raccourcis actifs, sans doublon', () => {
  const onClose = vi.fn();
  render(<ShortcutsHelp onClose={onClose} />);
  const dialog = screen.getByRole('dialog', { name: 'Raccourcis clavier' });
  const shown = [...dialog.querySelectorAll('kbd')].map((kbd) => kbd.textContent);
  const expected = shortcuts.flatMap(({ chords }) => chords.map(chordLabel));
  expect(shown).toEqual(expected);
  expect(new Set(shown).size).toBe(shown.length);
  expect(shown).toContain('Ctrl + Maj + Z');
  for (const shortcut of shortcuts)
    for (const { key, ctrl = false, shift = false } of shortcut.chords)
      expect(
        findShortcut({ key, ctrlKey: ctrl, metaKey: false, shiftKey: shift, altKey: false }),
      ).toBe(shortcut);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Fermer' }));
  expect(onClose).toHaveBeenCalledOnce();
});
