import { SaveProjectUseCase } from '@asit/application';
import { createEmptyProject } from '@asit/domain';
import { describe, expect, it } from 'vitest';
import {
  fakeExportDiagram,
  FakeLayoutEngine,
  FixedClock,
  InMemoryProjectRepository,
  ManualScheduler,
  SequentialIds,
} from '../../../test-kit/src';
import { EditorViewModel } from '../index';

function setup() {
  const repository = new InMemoryProjectRepository();
  const scheduler = new ManualScheduler();
  const clock = new FixedClock(new Date('2026-12-18T09:00:00Z'));
  const project = createEmptyProject({
    id: 'p',
    name: 'Agence',
    author: 'Léa',
    date: '2026-12-17',
  });
  const vm = new EditorViewModel({
    project,
    ids: new SequentialIds('n'),
    saveProject: new SaveProjectUseCase(repository, clock),
    exportDiagram: fakeExportDiagram(),
    layoutEngine: new FakeLayoutEngine(),
    scheduler,
  });
  return { vm, repository, scheduler };
}

describe('EditorViewModel : métadonnées et enregistrement', () => {
  it('démarre enregistré, avec les métadonnées du projet', () => {
    const { vm } = setup();
    expect(vm.getSnapshot()).toMatchObject({
      saveStatus: 'saved',
      meta: { name: 'Agence', title: 'Agence', version: '1.0', author: 'Léa', date: '2026-12-17' },
    });
  });

  it('modifie titre, version et auteur de façon annulable', () => {
    const { vm, scheduler } = setup();
    vm.updateMeta({ title: 'SI siège', version: '1.1', author: 'Ada' });
    expect(vm.getSnapshot()).toMatchObject({
      meta: { name: 'Agence', title: 'SI siège', version: '1.1', author: 'Ada' },
      saveStatus: 'unsaved',
      canUndo: true,
    });
    expect(scheduler.pending).toBe(1);
    vm.undo();
    expect(vm.getSnapshot().meta).toMatchObject({ title: 'Agence', version: '1.0', author: 'Léa' });
  });

  it('ignore une modification de métadonnées sans effet', () => {
    const { vm, scheduler } = setup();
    vm.updateMeta({ title: 'Agence' });
    expect(vm.getSnapshot()).toMatchObject({ canUndo: false, saveStatus: 'saved' });
    expect(scheduler.pending).toBe(0);
  });

  it('enregistre automatiquement après une commande, une seule fois pour une rafale', async () => {
    const { vm, repository, scheduler } = setup();
    vm.addNode('server', { x: 0, y: 0 });
    vm.addNode('router', { x: 100, y: 0 });
    expect(vm.getSnapshot().saveStatus).toBe('unsaved');
    expect(scheduler.pending).toBe(1);
    expect(repository.projects.size).toBe(0);
    scheduler.runAll();
    await vm.save();
    expect(vm.getSnapshot().saveStatus).toBe('saved');
    const saved = repository.projects.get('p');
    expect(saved?.network.nodes.map((node) => node.type)).toEqual(['server', 'router']);
    expect(saved?.meta.date).toBe('2026-12-18');
  });

  it('passe par « saving » puis « saved » et annule l’enregistrement planifié', async () => {
    const { vm, scheduler } = setup();
    vm.updateMeta({ title: 'Nouveau titre' });
    const statuses: string[] = [];
    vm.subscribe(() => statuses.push(vm.getSnapshot().saveStatus));
    await vm.save();
    expect(statuses).toEqual(['saving', 'saved']);
    expect(scheduler.pending).toBe(0);
  });

  it('n’écrit rien quand le projet est déjà enregistré', async () => {
    const { vm, repository } = setup();
    await vm.save();
    expect(repository.projects.size).toBe(0);
  });

  it('signale un échec puis réussit au nouvel essai', async () => {
    const { vm, repository } = setup();
    vm.addNode('server', { x: 0, y: 0 });
    repository.failure = new Error('quota');
    await vm.save();
    expect(vm.getSnapshot().saveStatus).toBe('error');
    repository.failure = null;
    await vm.save();
    expect(vm.getSnapshot().saveStatus).toBe('saved');
    expect(repository.projects.get('p')?.network.nodes).toHaveLength(1);
  });

  it('reste « non enregistré » si le schéma change pendant l’enregistrement', async () => {
    const { vm, scheduler } = setup();
    vm.addNode('server', { x: 0, y: 0 });
    const saving = vm.save();
    vm.addNode('router', { x: 100, y: 0 });
    await saving;
    expect(vm.getSnapshot().saveStatus).toBe('unsaved');
    expect(scheduler.pending).toBe(1);
  });
});
