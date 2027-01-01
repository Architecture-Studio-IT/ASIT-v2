import {
  CreateProjectUseCase,
  CreateSampleProjectUseCase,
  DeleteProjectUseCase,
  ListProjectsUseCase,
  OpenProjectUseCase,
  SaveProjectUseCase,
} from '@asit/application';
import { createEmptyProject, type Project } from '@asit/domain';
import { describe, expect, it } from 'vitest';
import { FixedClock, InMemoryProjectRepository, SequentialIds } from '../../../test-kit/src';
import { ProjectsViewModel } from '../index';

function setup() {
  const repository = new InMemoryProjectRepository();
  const clock = new FixedClock(new Date('2026-12-17T10:00:00Z'));
  const ids = new SequentialIds('p');
  const opened: Project[] = [];
  const vm = new ProjectsViewModel({
    listProjects: new ListProjectsUseCase(repository),
    openProject: new OpenProjectUseCase(repository),
    createProject: new CreateProjectUseCase(ids, clock),
    createSampleProject: new CreateSampleProjectUseCase(ids, clock, repository),
    saveProject: new SaveProjectUseCase(repository, clock),
    deleteProject: new DeleteProjectUseCase(repository),
    onOpen: (project) => opened.push(project),
  });
  return { vm, repository, clock, opened };
}

const stored = (id: string, name: string) =>
  createEmptyProject({ id, name, author: 'Léa', date: '2026-12-16' });

describe('ProjectsViewModel', () => {
  it('démarre en chargement puis affiche une liste vide', async () => {
    const { vm } = setup();
    expect(vm.getSnapshot()).toEqual({
      status: 'loading',
      projects: [],
      unreadable: [],
      tooRecent: [],
    });
    await vm.load();
    expect(vm.getSnapshot()).toEqual({
      status: 'ready',
      projects: [],
      unreadable: [],
      tooRecent: [],
    });
  });

  it('crée un projet, l’enregistre, l’ouvre et l’ajoute à la liste', async () => {
    const { vm, repository, opened } = setup();
    await vm.load();
    await vm.create({ name: '  Agence  ', author: 'Léa' });
    expect(opened.map((project) => project.meta)).toEqual([
      { name: 'Agence', title: 'Agence', version: '1.0', date: '2026-12-17', author: 'Léa' },
    ]);
    expect(repository.projects.has('p-1')).toBe(true);
    expect(vm.getSnapshot()).toEqual({
      status: 'ready',
      projects: [{ id: 'p-1', name: 'Agence', updatedAt: '2026-12-17T10:00:00.000Z' }],
      unreadable: [],
      tooRecent: [],
    });
  });

  it('refuse un nom vide sans rien créer', async () => {
    const { vm, repository, opened } = setup();
    await vm.load();
    await vm.create({ name: '   ', author: 'Léa' });
    expect(vm.getSnapshot().errorCode).toBe('NAME_REQUIRED');
    expect(opened).toEqual([]);
    expect(repository.projects.size).toBe(0);
  });

  it('charge le projet d’exemple, l’ouvre et l’ajoute à la liste à chaque clic', async () => {
    const { vm, repository, clock, opened } = setup();
    await vm.load();
    await vm.createSample();
    clock.advance(1000);
    await vm.createSample();
    expect(opened.map(({ id, meta }) => [id, meta.name])).toEqual([
      ['p-1', 'Groupe Norvane'],
      ['p-2', 'Groupe Norvane'],
    ]);
    expect(repository.projects.get('p-1')).toEqual(opened[0]);
    expect(vm.getSnapshot()).toEqual({
      status: 'ready',
      projects: [
        { id: 'p-2', name: 'Groupe Norvane', updatedAt: '2026-12-17T10:00:01.000Z' },
        { id: 'p-1', name: 'Groupe Norvane', updatedAt: '2026-12-17T10:00:00.000Z' },
      ],
      unreadable: [],
      tooRecent: [],
    });
  });

  it('signale l’échec d’enregistrement du projet d’exemple sans l’ouvrir', async () => {
    const { vm, repository, opened } = setup();
    await vm.load();
    repository.failure = new Error('quota');
    await vm.createSample();
    expect(vm.getSnapshot()).toMatchObject({ status: 'ready', errorCode: 'SAVE_FAILED' });
    expect(opened).toEqual([]);
  });

  it('signale un échec d’enregistrement à la création', async () => {
    const { vm, repository, opened } = setup();
    await vm.load();
    repository.failure = new Error('quota');
    await vm.create({ name: 'Agence', author: '' });
    expect(vm.getSnapshot()).toMatchObject({ status: 'ready', errorCode: 'SAVE_FAILED' });
    expect(opened).toEqual([]);
  });

  it('ouvre un projet enregistré', async () => {
    const { vm, repository, opened } = setup();
    await repository.save(stored('a', 'Agence'), '2026-12-16T10:00:00.000Z');
    await vm.load();
    await vm.open('a');
    expect(opened.map((project) => project.id)).toEqual(['a']);
  });

  it('signale l’entrée illisible sans bloquer le projet sain', async () => {
    const { vm, repository, opened } = setup();
    await repository.save(stored('a', 'Sain'), '2026-12-16T10:00:00.000Z');
    await repository.save(stored('b', 'Abîmé'), '2026-12-16T11:00:00.000Z');
    repository.corrupted.add('b');
    await vm.load();
    expect(vm.getSnapshot()).toMatchObject({
      status: 'ready',
      unreadable: ['b'],
      errorCode: 'PROJECT_CORRUPTED',
    });
    expect(vm.getSnapshot().projects.map((project) => project.id)).toEqual(['b', 'a']);
    await vm.open('a');
    expect(opened.map((project) => project.id)).toEqual(['a']);
    await vm.open('b');
    expect(opened).toHaveLength(1);
    expect(vm.getSnapshot()).toMatchObject({ status: 'ready', errorCode: 'PROJECT_CORRUPTED' });
  });

  it('distingue un projet trop récent d’un projet illisible et ne le modifie pas', async () => {
    const { vm, repository, opened } = setup();
    await repository.save(stored('a', 'Récent'), '2026-12-16T10:00:00.000Z');
    repository.tooRecent.add('a');
    await vm.load();
    expect(vm.getSnapshot()).toMatchObject({
      status: 'ready',
      unreadable: [],
      tooRecent: ['a'],
      errorCode: 'PROJECT_TOO_RECENT',
    });
    await vm.open('a');
    await vm.rename('a', 'Autre');
    expect(opened).toEqual([]);
    expect(repository.projects.get('a')?.meta.name).toBe('Récent');
    expect(vm.getSnapshot().errorCode).toBe('PROJECT_TOO_RECENT');
  });

  it('renomme un projet', async () => {
    const { vm, repository, clock } = setup();
    await repository.save(stored('a', 'Agence'), '2026-12-16T10:00:00.000Z');
    await vm.load();
    clock.advance(1000);
    await vm.rename('a', 'Siège');
    expect(repository.projects.get('a')?.meta.name).toBe('Siège');
    expect(vm.getSnapshot().projects).toEqual([
      { id: 'a', name: 'Siège', updatedAt: '2026-12-17T10:00:01.000Z' },
    ]);
  });

  it('refuse de renommer avec un nom vide ou un projet absent', async () => {
    const { vm } = setup();
    await vm.load();
    await vm.rename('a', ' ');
    expect(vm.getSnapshot().errorCode).toBe('NAME_REQUIRED');
    await vm.rename('absent', 'Nom');
    expect(vm.getSnapshot().errorCode).toBe('NOT_FOUND');
  });

  it('supprime un projet de la liste et du stockage', async () => {
    const { vm, repository } = setup();
    await repository.save(stored('a', 'Agence'), '2026-12-16T10:00:00.000Z');
    await repository.save(stored('b', 'Siège'), '2026-12-16T11:00:00.000Z');
    await vm.load();
    await vm.remove('a');
    expect(vm.getSnapshot().projects.map((project) => project.id)).toEqual(['b']);
    expect(repository.projects.has('a')).toBe(false);
  });

  it('passe en erreur quand la liste ne peut pas être lue', async () => {
    const { vm, repository } = setup();
    repository.failure = new Error('stockage indisponible');
    await vm.load();
    expect(vm.getSnapshot()).toEqual({
      status: 'error',
      projects: [],
      unreadable: [],
      tooRecent: [],
      errorCode: 'LOAD_FAILED',
    });
  });

  it('signale un échec de suppression sans perdre la liste', async () => {
    const { vm, repository } = setup();
    await repository.save(stored('a', 'Agence'), '2026-12-16T10:00:00.000Z');
    await vm.load();
    repository.failure = new Error('panne');
    await vm.remove('a');
    expect(vm.getSnapshot()).toMatchObject({ status: 'ready', errorCode: 'DELETE_FAILED' });
    expect(vm.getSnapshot().projects).toHaveLength(1);
  });
});
