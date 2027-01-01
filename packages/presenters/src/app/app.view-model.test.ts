import { createEmptyProject } from '@asit/domain';
import { describe, expect, it } from 'vitest';
import {
  fakeEditorPorts,
  FixedClock,
  InMemoryProjectRepository,
  ManualScheduler,
  SequentialIds,
} from '../../../test-kit/src';
import { AppViewModel } from './app.view-model';

const deps = () => ({
  ids: new SequentialIds('id'),
  clock: new FixedClock(new Date('2026-12-17T10:00:00Z')),
  repository: new InMemoryProjectRepository(),
  scheduler: new ManualScheduler(),
  ...fakeEditorPorts(),
});
const project = (id: string) =>
  createEmptyProject({ id, name: id, author: '', date: '2026-12-17' });

describe('AppViewModel', () => {
  it('démarre sur l’écran des projets, sans projet ouvert', () => {
    expect(new AppViewModel({ ...deps(), platform: 'web' }).getSnapshot()).toEqual({
      platform: 'web',
      screen: 'projects',
      projectId: null,
    });
  });

  it('conserve la plateforme fournie', () => {
    expect(new AppViewModel({ ...deps(), platform: 'desktop' }).getSnapshot().platform).toBe(
      'desktop',
    );
  });

  it('ouvre l’éditeur sur un projet puis revient aux projets', async () => {
    const vm = new AppViewModel({ ...deps(), platform: 'web' });
    vm.openEditor(project('p1'));
    expect(vm.getSnapshot()).toMatchObject({ platform: 'web', screen: 'editor', projectId: 'p1' });
    expect(vm.getSnapshot().editor?.getProject().id).toBe('p1');
    await vm.closeEditor();
    expect(vm.getSnapshot()).toEqual({ platform: 'web', screen: 'projects', projectId: null });
  });

  it('notifie les abonnés à chaque changement d’écran', async () => {
    const vm = new AppViewModel({ ...deps(), platform: 'web' });
    let notifications = 0;
    vm.subscribe(() => notifications++);
    vm.openEditor(project('p1'));
    vm.openEditor(project('p2'));
    await vm.closeEditor();
    expect(notifications).toBe(3);
    expect(vm.getSnapshot().projectId).toBeNull();
  });

  it('ne notifie pas quand l’écran ne change pas', async () => {
    const vm = new AppViewModel({ ...deps(), platform: 'web' });
    const before = vm.getSnapshot();
    let notifications = 0;
    vm.subscribe(() => notifications++);
    await vm.closeEditor();
    vm.openEditor(project('p1'));
    const opened = vm.getSnapshot();
    vm.openEditor(project('p1'));
    expect(notifications).toBe(1);
    expect(vm.getSnapshot()).toBe(opened);
    expect(before).not.toBe(opened);
  });

  it('crée un projet depuis la liste et ouvre l’éditeur dessus', async () => {
    const vm = new AppViewModel({ ...deps(), platform: 'web' });
    await vm.projects.create({ name: 'Agence', author: 'Léa' });
    expect(vm.getSnapshot()).toMatchObject({ screen: 'editor', projectId: 'id-1' });
    expect(vm.getSnapshot().editor?.getSnapshot().meta).toMatchObject({
      name: 'Agence',
      author: 'Léa',
    });
  });

  it('enregistre les modifications en attente au retour et recharge la liste', async () => {
    const dependencies = deps();
    const vm = new AppViewModel({ ...dependencies, platform: 'web' });
    await vm.projects.create({ name: 'Agence', author: 'Léa' });
    vm.getSnapshot().editor?.addNode('server', { x: 0, y: 0 });
    dependencies.clock.advance(1000);
    await vm.closeEditor();
    expect(dependencies.repository.projects.get('id-1')?.network.nodes).toHaveLength(1);
    expect(vm.projects.getSnapshot()).toEqual({
      status: 'ready',
      projects: [{ id: 'id-1', name: 'Agence', updatedAt: '2026-12-17T10:00:01.000Z' }],
      unreadable: [],
      tooRecent: [],
    });
    await vm.projects.open('id-1');
    expect(vm.getSnapshot().editor?.getSnapshot().nodes).toHaveLength(1);
  });
});
