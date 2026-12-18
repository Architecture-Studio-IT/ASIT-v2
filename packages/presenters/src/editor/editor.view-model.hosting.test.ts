import { SaveProjectUseCase } from '@asit/application';
import { createEmptyProject, validateProject } from '@asit/domain';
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

/** Réseau : serveur e-1, routeur e-2 ; fonctionnel : application e-3, base de données e-4. */
function editor() {
  const project = createEmptyProject({ id: 'p', name: 'Test', author: '', date: '2026-12-17' });
  const vm = new EditorViewModel({
    project,
    ids: new SequentialIds('e'),
    saveProject: new SaveProjectUseCase(
      new InMemoryProjectRepository(),
      new FixedClock(new Date(0)),
    ),
    exportDiagram: fakeExportDiagram(),
    layoutEngine: new FakeLayoutEngine(),
    scheduler: new ManualScheduler(),
  });
  vm.addNode('server', { x: 0, y: 0 }, 'srv-app');
  vm.addNode('router', { x: 200, y: 0 });
  vm.setActiveView('functional');
  vm.addNode('application', { x: 0, y: 0 }, 'Portail');
  vm.addNode('database', { x: 200, y: 0 });
  vm.markSaved();
  return vm;
}

describe('Lien « héberge » entre serveur et application', () => {
  it('enregistre l’hôte d’une application et l’expose dans les deux sens', () => {
    const vm = editor();
    expect(vm.getSnapshot()).toMatchObject({ hostedBy: {}, hosts: {} });
    expect(vm.setHosting('e-3', 'e-1')).toEqual({ ok: true, value: undefined });
    expect(vm.getProject().hosting).toEqual([{ applicationId: 'e-3', serverId: 'e-1' }]);
    expect(vm.getSnapshot()).toMatchObject({
      hostedBy: { 'e-3': 'e-1' },
      hosts: { 'e-1': ['e-3'] },
      saveStatus: 'unsaved',
    });
    vm.setActiveView('network');
    expect(vm.getSnapshot().hosts).toEqual({ 'e-1': ['e-3'] });
    expect(validateProject(vm.getProject()).ok).toBe(true);
  });

  it('liste les serveurs et applications candidats avec leur nom', () => {
    const vm = editor();
    expect(vm.getSnapshot().servers.map(({ id, label }) => [id, label])).toEqual([
      ['e-1', 'srv-app'],
    ]);
    expect(vm.getSnapshot().applications.map(({ id, label }) => [id, label])).toEqual([
      ['e-3', 'Portail'],
    ]);
  });

  it('remplace l’hôte, le retire avec null et annule chaque étape', () => {
    const vm = editor();
    vm.setActiveView('network');
    vm.addNode('server', { x: 0, y: 200 });
    vm.setHosting('e-3', 'e-1');
    vm.setHosting('e-3', 'e-5');
    expect(vm.getSnapshot().hostedBy).toEqual({ 'e-3': 'e-5' });
    expect(vm.getSnapshot().hosts).toEqual({ 'e-5': ['e-3'] });
    vm.setHosting('e-3', null);
    expect(vm.getProject().hosting).toEqual([]);
    vm.undo();
    expect(vm.getSnapshot().hostedBy).toEqual({ 'e-3': 'e-5' });
    vm.undo();
    expect(vm.getSnapshot().hostedBy).toEqual({ 'e-3': 'e-1' });
    vm.undo();
    expect(vm.getSnapshot().hostedBy).toEqual({});
  });

  it('ne crée pas d’entrée d’historique pour un hôte inchangé', () => {
    const vm = editor();
    vm.setHosting('e-3', null);
    vm.setHosting('e-3', 'e-1');
    const before = vm.getSnapshot();
    expect(vm.setHosting('e-3', 'e-1')).toEqual({ ok: true, value: undefined });
    expect(vm.getSnapshot()).toBe(before);
    vm.undo();
    expect(vm.getSnapshot().hostedBy).toEqual({});
    expect(vm.getSnapshot().canUndo).toBe(true);
  });

  it.each([
    ['un serveur inconnu', 'e-3', '?'],
    ['un nœud qui n’est pas un serveur', 'e-3', 'e-2'],
    ['une application inconnue', '?', 'e-1'],
    ['un nœud qui n’est pas une application', 'e-4', 'e-1'],
    ['un serveur à la place de l’application', 'e-1', null],
  ])('refuse %s avec HOSTING_INVALID sans rien changer', (_, applicationId, serverId) => {
    const vm = editor();
    const before = vm.getSnapshot();
    expect(vm.setHosting(applicationId, serverId)).toEqual({
      ok: false,
      error: 'HOSTING_INVALID',
    });
    expect(vm.getSnapshot()).toBe(before);
  });

  it('retire le lien quand le serveur ou l’application est supprimé', () => {
    const vm = editor();
    vm.setHosting('e-3', 'e-1');
    vm.setActiveView('network');
    vm.select(['e-1']);
    vm.deleteSelection();
    expect(vm.getSnapshot()).toMatchObject({ hostedBy: {}, hosts: {} });
    expect(validateProject(vm.getProject()).ok).toBe(true);
    vm.undo();
    expect(vm.getSnapshot().hostedBy).toEqual({ 'e-3': 'e-1' });
    vm.setActiveView('functional');
    vm.select(['e-3']);
    vm.deleteSelection();
    expect(vm.getProject().hosting).toEqual([]);
    expect(validateProject(vm.getProject()).ok).toBe(true);
  });

  it('signale les flux fonctionnels sans sens, jamais les liens réseau', () => {
    const vm = editor();
    const flow = vm.connect('e-3', 'e-4');
    if (!flow.ok) throw Error('Flux absent');
    expect(vm.getSnapshot().completeness.linksWithoutDirection).toEqual([flow.value]);
    vm.updateLink(flow.value, { direction: 'forward' });
    expect(vm.getSnapshot().completeness.linksWithoutDirection).toEqual([]);
    vm.setActiveView('network');
    vm.connect('e-1', 'e-2');
    expect(vm.getSnapshot().completeness.linksWithoutDirection).toEqual([]);
  });
});
