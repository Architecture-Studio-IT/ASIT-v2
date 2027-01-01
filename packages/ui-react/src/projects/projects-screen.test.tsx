import { AppViewModel } from '@asit/presenters';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fakeEditorPorts,
  FixedClock,
  InMemoryProjectRepository,
  ManualScheduler,
  SequentialIds,
} from '../../../test-kit/src';
import { ProjectsScreen } from './projects-screen';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Clique puis laisse se terminer les promesses du view-model (stockage en mémoire). */
async function click(element: HTMLElement) {
  fireEvent.click(element);
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

/** Prépare des projets nommés (identifiants p-1, p-2…) puis affiche l'écran sur la liste chargée. */
async function setup(names: readonly string[] = [], corrupted: readonly string[] = []) {
  const repository = new InMemoryProjectRepository();
  const app = new AppViewModel({
    platform: 'web',
    ids: new SequentialIds('p'),
    clock: new FixedClock(new Date('2026-12-17T10:00:00Z')),
    repository,
    scheduler: new ManualScheduler(),
    ...fakeEditorPorts(),
  });
  for (const name of names) {
    await app.projects.create({ name, author: '' });
    await app.closeEditor();
  }
  for (const id of corrupted) repository.corrupted.add(id);
  render(<ProjectsScreen projects={app.projects} />);
  await act(() => app.projects.load());
  return { app, repository };
}

describe('ProjectsScreen', () => {
  it('affiche « Aucun projet » et le formulaire de création sans projet', async () => {
    await setup();
    expect(screen.getByText('Aucun projet')).toBeTruthy();
    expect(screen.getByRole('form', { name: 'Nouveau projet' })).toBeTruthy();
    expect(screen.getByLabelText('Nom')).toBeTruthy();
    expect(screen.getByLabelText('Auteur')).toBeTruthy();
  });

  it('crée le projet saisi et ouvre l’éditeur', async () => {
    const { app, repository } = await setup();
    fireEvent.change(screen.getByLabelText('Nom'), { target: { value: 'Agence' } });
    fireEvent.change(screen.getByLabelText('Auteur'), { target: { value: 'Léa' } });
    await click(screen.getByRole('button', { name: 'Créer le projet' }));
    expect(app.getSnapshot()).toMatchObject({ screen: 'editor', projectId: 'p-1' });
    expect(repository.projects.get('p-1')?.meta).toMatchObject({ name: 'Agence', author: 'Léa' });
  });

  it('signale un nom manquant', async () => {
    await setup();
    await click(screen.getByRole('button', { name: 'Créer le projet' }));
    expect(screen.getByRole('alert').textContent).toBe('Donnez un nom au projet.');
  });

  it('charge le projet d’exemple même quand la liste n’est pas vide', async () => {
    const { app, repository } = await setup(['Agence']);
    await click(screen.getByRole('button', { name: 'Charger le projet d’exemple' }));
    expect(app.getSnapshot()).toMatchObject({ screen: 'editor', projectId: 'p-2' });
    expect(repository.projects.get('p-2')?.meta.name).toBe('Groupe Norvane');
    expect(repository.projects.has('p-1')).toBe(true);
  });

  it('liste les projets et en ouvre un', async () => {
    const { app } = await setup(['Agence']);
    const item = screen.getByRole('listitem');
    expect(within(item).getByText('Agence')).toBeTruthy();
    expect(item.querySelector('time')?.getAttribute('datetime')).toBe('2026-12-17T10:00:00.000Z');
    await click(screen.getByRole('button', { name: 'Ouvrir « Agence »' }));
    expect(app.getSnapshot().projectId).toBe('p-1');
  });

  it('ne supprime qu’après confirmation', async () => {
    const { repository } = await setup(['Agence']);
    const confirm = vi.fn(() => false);
    vi.stubGlobal('confirm', confirm);
    await click(screen.getByRole('button', { name: 'Supprimer « Agence »' }));
    expect(confirm).toHaveBeenCalledWith(
      'Supprimer le projet « Agence » ? Cette action est définitive.',
    );
    expect(screen.getByText('Agence')).toBeTruthy();
    expect(repository.projects.has('p-1')).toBe(true);
    confirm.mockReturnValue(true);
    await click(screen.getByRole('button', { name: 'Supprimer « Agence »' }));
    expect(screen.getByText('Aucun projet')).toBeTruthy();
    expect(repository.projects.has('p-1')).toBe(false);
  });

  it('signale l’entrée illisible et laisse ouvrir le projet sain', async () => {
    await setup(['Sain', 'Abîmé'], ['p-2']);
    expect(screen.getByRole('alert').textContent).toContain('illisible');
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Ouvrir « Abîmé »' }).disabled,
    ).toBe(true);
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Ouvrir « Sain »' }).disabled,
    ).toBe(false);
    expect(screen.getByText('Illisible')).toBeTruthy();
  });

  it('invite à mettre ASIT à jour pour un projet plus récent, sans permettre de l’ouvrir', async () => {
    const { app, repository } = await setup(['Récent']);
    repository.tooRecent.add('p-1');
    await act(() => app.projects.load());
    expect(screen.getByRole('alert').textContent).toContain('Mettez ASIT à jour');
    expect(screen.getByText('Mise à jour d’ASIT requise')).toBeTruthy();
    expect(screen.queryByText('Illisible')).toBeNull();
    const open = screen.getByRole<HTMLButtonElement>('button', { name: 'Ouvrir « Récent »' });
    expect(open.disabled).toBe(true);
  });
});
