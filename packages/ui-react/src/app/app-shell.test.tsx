import { AppViewModel } from '@asit/presenters';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AppShell } from './app-shell';

afterEach(cleanup);

describe('AppShell', () => {
  it('affiche le titre, la mention web et l’écran des projets', () => {
    render(<AppShell viewModel={new AppViewModel({ platform: 'web' })} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'ASIT — Architect Studio IT',
    );
    expect(screen.getByText('Version web')).toBeTruthy();
    expect(screen.getByRole('main').dataset['screen']).toBe('projects');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Projets');
  });

  it('affiche la mention de bureau sur desktop', () => {
    render(<AppShell viewModel={new AppViewModel({ platform: 'desktop' })} />);
    expect(screen.getByText('Application de bureau')).toBeTruthy();
  });

  it('suit l’écran courant du view-model', () => {
    const vm = new AppViewModel({ platform: 'web' });
    render(<AppShell viewModel={vm} />);
    act(() => vm.openEditor('p1'));
    expect(screen.getByRole('main').dataset['screen']).toBe('editor');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Éditeur');
    act(() => vm.closeEditor());
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Projets');
  });
});
