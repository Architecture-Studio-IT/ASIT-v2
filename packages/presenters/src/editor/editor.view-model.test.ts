import {
  createEmptyProject,
  FUNCTIONAL_NODE_TYPES,
  validateProject,
  type Project,
} from '@asit/domain';
import { SaveProjectUseCase } from '@asit/application';
import { describe, expect, it, vi } from 'vitest';
import {
  fakeExportDiagram,
  FakeLayoutEngine,
  FixedClock,
  InMemoryProjectRepository,
  ManualScheduler,
  SequentialIds,
} from '../../../test-kit/src';
import { EditorViewModel } from '../index';

const empty = createEmptyProject({ id: 'p', name: 'Test', author: '', date: '2026-12-17' });
const editor = (project = empty) =>
  new EditorViewModel({
    project,
    ids: new SequentialIds('n'),
    saveProject: new SaveProjectUseCase(
      new InMemoryProjectRepository(),
      new FixedClock(new Date(0)),
    ),
    exportDiagram: fakeExportDiagram(),
    layoutEngine: new FakeLayoutEngine(),
    scheduler: new ManualScheduler(),
  });
const position = { x: 10, y: 20 };

describe('EditorViewModel', () => {
  it('publie le serveur avec son identifiant et sa position', () => {
    const vm = editor();
    const changed = vi.fn();
    vm.subscribe(changed);
    vm.undo();
    vm.redo();
    vm.addNode('server', position);
    expect(changed).toHaveBeenCalledOnce();
    expect(vm.getSnapshot()).toMatchObject({
      activeView: 'network',
      nodes: [{ id: 'n-1', type: 'server', position }],
      dirty: true,
      canUndo: true,
      canRedo: false,
    });
  });

  it('refuse un type hors vue sans changer le projet ni consommer un id', () => {
    const vm = editor();
    const before = vm.getSnapshot();
    expect(vm.addNode('database', position)).toEqual({ ok: false, error: 'NODE_TYPE_NOT_IN_VIEW' });
    expect(vm.getSnapshot()).toBe(before);
    vm.addNode('router', position);
    expect(vm.getSnapshot().nodes[0]?.id).toBe('n-1');
  });

  it('annule et refait à l’identique sans sélection orpheline', () => {
    const vm = editor();
    vm.addNode('server', position);
    const added = vm.getProject();
    vm.select(['n-1']);
    vm.undo();
    expect(vm.getSnapshot()).toMatchObject({
      nodes: [],
      selection: [],
      dirty: false,
      canRedo: true,
    });
    vm.redo();
    expect(vm.getProject()).toEqual(added);
  });

  it('annule dix déplacements en une fois et refait le dernier état', () => {
    const vm = editor();
    vm.addNode('server', position);
    for (let x = 1; x <= 10; x++) vm.moveNode('n-1', { x, y: 0 });
    vm.undo();
    expect(vm.getSnapshot().nodes[0]?.position).toEqual(position);
    vm.redo();
    expect(vm.getSnapshot().nodes[0]?.position).toEqual({ x: 10, y: 0 });
  });

  it('modifie les propriétés sans altérer l’instantané précédent', () => {
    const vm = editor();
    vm.addNode('server', position);
    const before = vm.getSnapshot();
    const patch = { label: 'API', ip: '10.0.0.1', model: 'M', technology: 'Linux', notes: 'DMZ' };
    vm.updateNode('n-1', patch);
    expect(vm.getSnapshot().nodes[0]).toMatchObject(patch);
    expect(before.nodes[0]?.ip).toBeUndefined();
    vm.undo();
    expect(vm.getSnapshot().nodes).toEqual(before.nodes);
  });

  it('isole la palette, la sélection et les modifications de la vue fonctionnelle', () => {
    const vm = editor();
    vm.addNode('server', position);
    vm.select(['n-1']);
    vm.setActiveView('functional');
    expect(vm.getSnapshot()).toMatchObject({
      palette: FUNCTIONAL_NODE_TYPES,
      nodes: [],
      selection: [],
    });
    vm.addNode('database', position);
    vm.updateNode('n-1', { label: 'X' });
    expect(vm.getProject().functional.nodes[0]?.type).toBe('database');
    expect(vm.getProject().network.nodes[0]?.label).not.toBe('X');
  });

  it('déplace un point de connexion sur le contour du nœud, en une étape annulable', () => {
    const vm = editor();
    vm.addNode('server', position);
    vm.markSaved();
    vm.moveAnchor('n-1', 'source', { side: 'right', offset: 0.25 });
    expect(vm.getSnapshot()).toMatchObject({
      nodes: [{ sourceAnchor: { side: 'right', offset: 0.25 } }],
      dirty: true,
    });
    expect(vm.getSnapshot().nodes[0]?.targetAnchor).toBeUndefined();
    vm.undo();
    expect(vm.getSnapshot().nodes[0]?.sourceAnchor).toBeUndefined();
    expect(vm.getSnapshot().dirty).toBe(false);
  });

  it('borne le décalage du point entre 0 et 1 et ignore un nœud absent ou un point inchangé', () => {
    const vm = editor();
    vm.addNode('server', position);
    vm.moveAnchor('n-1', 'target', { side: 'left', offset: 1.4 });
    expect(vm.getSnapshot().nodes[0]?.targetAnchor).toEqual({ side: 'left', offset: 1 });
    vm.moveAnchor('n-1', 'target', { side: 'left', offset: -2 });
    expect(vm.getSnapshot().nodes[0]?.targetAnchor).toEqual({ side: 'left', offset: 0 });
    const before = vm.getSnapshot();
    vm.moveAnchor('n-1', 'target', { side: 'left', offset: 0 });
    vm.moveAnchor('absent', 'target', { side: 'top', offset: 0.5 });
    expect(vm.getSnapshot()).toBe(before);
  });

  it('retrouve le point sauvegardé même entre deux déplacements', () => {
    const vm = editor();
    vm.addNode('server', position);
    vm.moveNode('n-1', { x: 1, y: 2 });
    vm.markSaved();
    expect(vm.getSnapshot().dirty).toBe(false);
    vm.moveNode('n-1', position);
    expect(vm.getSnapshot().dirty).toBe(true);
    vm.undo();
    expect(vm.getSnapshot().dirty).toBe(false);
    expect(vm.getSnapshot().nodes[0]?.position.x).toBe(1);
  });

  it('filtre la sélection et sépare les déplacements sans salir le projet', () => {
    const vm = editor();
    vm.addNode('server', position);
    vm.markSaved();
    vm.select(['absent', 'n-1', 'n-1']);
    expect(vm.getSnapshot()).toMatchObject({ selection: ['n-1'], dirty: false });
    vm.moveNode('n-1', { x: 1, y: 2 });
    vm.select([]);
    vm.moveNode('n-1', position);
    vm.undo();
    expect(vm.getSnapshot().nodes[0]?.position.x).toBe(1);
  });

  it.each(['network', 'functional'] as const)(
    'supprime les liens et hébergements concernés dans %s uniquement',
    (view) => {
      const ids = ['a', 'b', 'c'];
      const project: Project = {
        ...empty,
        network: {
          ...empty.network,
          nodes: ids.map((id) => ({ id, label: id, type: 'server', position })),
          links: [
            { id: 'in', from: 'b', to: 'a', direction: 'forward', style: 'solid' },
            { id: 'out', from: 'a', to: 'c', direction: 'forward', style: 'solid' },
          ],
        },
        functional: {
          ...empty.functional,
          nodes: ids.map((id) => ({ id, label: id, type: 'application', position })),
        },
        hosting: [
          { serverId: 'a', applicationId: 'b' },
          { serverId: 'b', applicationId: 'a' },
        ],
      };
      const vm = editor(project);
      vm.setActiveView(view);
      vm.select(['a', 'c']);
      vm.deleteSelection();
      expect(vm.getSnapshot()).toMatchObject({ nodes: [{ id: 'b' }], selection: [], links: [] });
      expect(vm.getProject().hosting).toEqual([project.hosting[view === 'network' ? 1 : 0]]);
      expect(validateProject(vm.getProject()).ok).toBe(true);
      vm.undo();
      expect(vm.getProject()).toEqual(project);
    },
  );
});
