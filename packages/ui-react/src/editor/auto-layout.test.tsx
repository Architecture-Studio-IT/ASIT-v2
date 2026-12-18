import { AppViewModel } from '@asit/presenters';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fakeEditorPorts, InMemoryProjectRepository, ManualScheduler } from '../../../test-kit/src';
import { EditorScreen } from './editor-screen';

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('affiche un message quand la disposition automatique échoue, sans modifier le schéma', async () => {
  const ports = fakeEditorPorts();
  ports.layoutEngine.result = { ok: false, error: 'LAYOUT_FAILED' };
  const app = new AppViewModel({
    platform: 'web',
    ids: { next: () => 'id' },
    clock: { now: () => new Date(0) },
    repository: new InMemoryProjectRepository(),
    scheduler: new ManualScheduler(),
    ...ports,
  });
  await app.projects.create({ name: 'Agence', author: '' });
  const editor = app.getSnapshot().editor;
  if (!editor) throw Error('Éditeur absent');
  const project = editor.getProject();
  render(<EditorScreen editor={editor} onClose={() => {}} />);
  expect(screen.queryByRole('alert')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Disposer automatiquement' }));
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

  expect(screen.getByRole('alert').textContent).toBe(
    'La disposition automatique a échoué : le schéma n’a pas été modifié.',
  );
  expect(editor.getProject()).toBe(project);
  expect(ports.layoutEngine.calls).toHaveLength(1);
});
