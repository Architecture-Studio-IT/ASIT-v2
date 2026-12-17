import { AppViewModel } from '@asit/presenters';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './app-shell';

const deps = { ids: { next: () => 'id' }, clock: { now: () => new Date(0) } };
afterEach(cleanup);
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
it('ouvre un schéma réseau vide', () => {
  render(<AppShell viewModel={new AppViewModel({ ...deps, platform: 'web' })} />);
  act(() => screen.getByRole('button', { name: 'Nouveau schéma' }).click());
  expect(screen.getByRole('button', { name: 'Serveur' })).toBeTruthy();
});

describe('AppShell', () => {
  it('affiche le titre, la mention web et l’écran des projets', () => {
    render(<AppShell viewModel={new AppViewModel({ ...deps, platform: 'web' })} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'ASIT — Architect Studio IT',
    );
    expect(screen.getByText('Version web')).toBeTruthy();
    expect(screen.getByRole('main').dataset['screen']).toBe('projects');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Projets');
  });

  it('affiche la mention de bureau sur desktop', () => {
    render(<AppShell viewModel={new AppViewModel({ ...deps, platform: 'desktop' })} />);
    expect(screen.getByText('Application de bureau')).toBeTruthy();
  });

  it('suit l’écran courant du view-model', () => {
    const vm = new AppViewModel({ ...deps, platform: 'web' });
    render(<AppShell viewModel={vm} />);
    act(() => vm.openEditor('p1'));
    expect(screen.getByRole('main').dataset['screen']).toBe('editor');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Éditeur');
    act(() => vm.closeEditor());
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Projets');
  });
});
