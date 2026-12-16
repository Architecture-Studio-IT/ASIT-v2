import { ViewModel, type HomeSnapshot } from '@asit/presenters';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { HomePage } from './home-page';

class StubHomeViewModel extends ViewModel<HomeSnapshot> {
  constructor(initial: HomeSnapshot) {
    super(initial);
  }
  show(next: HomeSnapshot): void {
    this.setState(next);
  }
}

afterEach(cleanup);

describe('HomePage', () => {
  it('affiche le titre et l’état de chargement', () => {
    render(<HomePage viewModel={new StubHomeViewModel({ status: 'loading', platform: 'web' })} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'ASIT — Architect Studio IT',
    );
    expect(screen.getByRole('status').textContent).toBe('Chargement…');
    expect(screen.getByText('Version web')).toBeTruthy();
  });

  it('se met à jour quand le view-model change', () => {
    const vm = new StubHomeViewModel({ status: 'loading', platform: 'desktop' });
    render(<HomePage viewModel={vm} />);
    act(() => vm.show({ status: 'ready', platform: 'desktop', visitCount: 3 }));
    expect(screen.getByRole('status').textContent).toBe('Visite n° 3 sur cet appareil');
    expect(screen.getByText('Application de bureau')).toBeTruthy();
  });

  it('traduit un code d’erreur en texte français', () => {
    render(
      <HomePage
        viewModel={
          new StubHomeViewModel({ status: 'error', platform: 'web', errorCode: 'INVALID_COUNTER' })
        }
      />,
    );
    expect(screen.getByRole('alert').textContent).toBe('Le compteur local est illisible.');
  });
});
