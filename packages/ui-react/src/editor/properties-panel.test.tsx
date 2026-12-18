import { AppViewModel, type EditorViewModel } from '@asit/presenters';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { fakeEditorPorts, InMemoryProjectRepository, ManualScheduler } from '../../../test-kit/src';
import { PropertiesPanel } from './properties-panel';
afterEach(cleanup);
const at = { x: 0, y: 0 };
/** Projet « 1 » : serveur « 2 » en réseau, application « 3 » en fonctionnel. */
async function openEditor(): Promise<EditorViewModel> {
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
  editor.addNode('server', at, 'srv-web');
  editor.setActiveView('functional');
  editor.addNode('application', at, 'Portail');
  return editor;
}
const panel = (editor: EditorViewModel) => (
  <PropertiesPanel state={editor.getSnapshot()} editor={editor} />
);
it('héberge l’application choisie et la liste dans le panneau du serveur', async () => {
  const editor = await openEditor();
  editor.select(['3']);
  const { rerender } = render(panel(editor));
  const host = screen.getByLabelText('Hébergée sur');
  expect(
    within(host)
      .getAllByRole('option')
      .map((o) => o.textContent),
  ).toEqual(['Aucun serveur', 'srv-web']);
  fireEvent.change(host, { target: { value: '2' } });
  expect(editor.getSnapshot().hostedBy).toEqual({ '3': '2' });
  rerender(panel(editor));
  expect(screen.getByLabelText('Hébergée sur')).toHaveProperty('value', '2');
  editor.setActiveView('network');
  editor.select(['2']);
  rerender(panel(editor));
  expect(screen.queryByLabelText('Hébergée sur')).toBeNull();
  expect(within(screen.getByRole('list', { name: 'Héberge' })).getByText('Portail')).toBeTruthy();
});
it('détache l’application et indique qu’un serveur n’héberge rien', async () => {
  const editor = await openEditor();
  editor.setHosting('3', '2');
  editor.select(['3']);
  const { rerender } = render(panel(editor));
  fireEvent.change(screen.getByLabelText('Hébergée sur'), { target: { value: '' } });
  expect(editor.getSnapshot().hostedBy).toEqual({});
  editor.setActiveView('network');
  editor.select(['2']);
  rerender(panel(editor));
  expect(screen.queryByRole('list', { name: 'Héberge' })).toBeNull();
  expect(screen.getByText('Aucune application hébergée.')).toBeTruthy();
});
it('qualifie un flux fonctionnel : nature synchrone ou asynchrone et sens manquant', async () => {
  const editor = await openEditor();
  editor.addNode('database', at);
  const flow = editor.connect('3', '4');
  if (!flow.ok) throw Error('Flux absent');
  editor.select([flow.value]);
  const { rerender } = render(panel(editor));
  expect(screen.getByText('Sens manquant').querySelector('svg')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Style'), { target: { value: 'dashed' } });
  fireEvent.change(screen.getByLabelText('Sens'), { target: { value: 'forward' } });
  rerender(panel(editor));
  expect(screen.getByRole('option', { name: 'Asynchrone (pointillé)' })).toBeTruthy();
  expect(screen.queryByText('Sens manquant')).toBeNull();
  expect(editor.getSnapshot().links[0]).toMatchObject({ style: 'dashed', direction: 'forward' });
});
