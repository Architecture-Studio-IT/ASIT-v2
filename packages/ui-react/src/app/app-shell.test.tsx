import { AppViewModel } from '@asit/presenters';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeExportPorts, InMemoryProjectRepository, ManualScheduler } from '../../../test-kit/src';
import { AppShell } from './app-shell';

const deps = () => ({
  ids: { next: () => 'id' },
  clock: { now: () => new Date(0) },
  repository: new InMemoryProjectRepository(),
  scheduler: new ManualScheduler(),
  ...fakeExportPorts(),
});
afterEach(cleanup);

/** Clique puis laisse se terminer les promesses du view-model (stockage en mémoire). */
async function click(element: HTMLElement) {
  fireEvent.click(element);
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}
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
  vi.unstubAllGlobals();
});
it('crée un projet, ouvre son schéma réseau vide puis revient à la liste', async () => {
  const vm = new AppViewModel({ ...deps(), platform: 'web' });
  render(<AppShell viewModel={vm} />);
  await act(() => vm.projects.load());
  fireEvent.change(screen.getByLabelText('Nom'), { target: { value: 'Agence' } });
  await click(screen.getByRole('button', { name: 'Créer le projet' }));
  expect(screen.getByRole('button', { name: 'Serveur' })).toBeTruthy();
  expect(screen.getByRole('status').textContent).toBe('Enregistré');
  fireEvent.change(screen.getByLabelText('Titre'), { target: { value: 'SI agence' } });
  expect(screen.getByRole('status').textContent).toBe('Non enregistré');
  await click(screen.getByRole('button', { name: 'Retour aux projets' }));
  expect(screen.getByRole('button', { name: 'Ouvrir « Agence »' })).toBeTruthy();
});

describe('AppShell', () => {
  it('affiche le titre, la mention web et l’écran des projets', () => {
    render(<AppShell viewModel={new AppViewModel({ ...deps(), platform: 'web' })} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'ASIT — Architect Studio IT',
    );
    expect(screen.getByText('Version web')).toBeTruthy();
    expect(screen.getByRole('main').dataset['screen']).toBe('projects');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Projets');
  });

  it('affiche la mention de bureau sur desktop', () => {
    render(<AppShell viewModel={new AppViewModel({ ...deps(), platform: 'desktop' })} />);
    expect(screen.getByText('Application de bureau')).toBeTruthy();
  });

  it('suit l’écran courant du view-model', async () => {
    const vm = new AppViewModel({ ...deps(), platform: 'web' });
    render(<AppShell viewModel={vm} />);
    await act(() => vm.projects.create({ name: 'Agence', author: '' }));
    expect(screen.getByRole('main').dataset['screen']).toBe('editor');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Éditeur');
    await act(() => vm.closeEditor());
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Projets');
  });
});
