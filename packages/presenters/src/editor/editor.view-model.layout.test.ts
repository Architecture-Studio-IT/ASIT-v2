import { SaveProjectUseCase, type LayoutResult } from '@asit/application';
import { createEmptyProject, err, ok } from '@asit/domain';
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

const STACK = { x: 100, y: 100 };

/** Éditeur dont la vue réseau compte une zone « z-1 » et dix nœuds empilés en son centre (n-2 à n-11). */
function setup() {
  const engine = new FakeLayoutEngine();
  const vm = new EditorViewModel({
    project: createEmptyProject({ id: 'p', name: 'Test', author: '', date: '2026-12-18' }),
    ids: new SequentialIds('n'),
    saveProject: new SaveProjectUseCase(
      new InMemoryProjectRepository(),
      new FixedClock(new Date(0)),
    ),
    exportDiagram: fakeExportDiagram(),
    scheduler: new ManualScheduler(),
    layoutEngine: engine,
  });
  vm.addZone('subnet', { x: 0, y: 0, width: 200, height: 200 });
  for (let index = 0; index < 10; index++) vm.addNode('server', STACK);
  const ids = vm.getSnapshot().nodes.map((node) => node.id);
  return { vm, engine, ids };
}

/** Disposition en grille 2 × 5 à l'intérieur d'une zone agrandie. */
const spreadLayout = (ids: readonly string[]): LayoutResult => ({
  positions: Object.fromEntries(
    ids.map((id, index) => [
      id,
      { x: 120 + (index % 2) * 240, y: 80 + Math.floor(index / 2) * 120 },
    ]),
  ),
  zoneRects: { 'n-1': { x: 0, y: 0, width: 600, height: 640 } },
});

const geometry = (vm: EditorViewModel) => {
  const { nodes, zones } = vm.getSnapshot();
  return {
    positions: Object.fromEntries(nodes.map((node) => [node.id, node.position])),
    zoneRects: Object.fromEntries(zones.map((zone) => [zone.id, zone.rect])),
  };
};

describe('EditorViewModel : disposition automatique', () => {
  it('démarre sans disposition en cours', () => {
    expect(setup().vm.getSnapshot().layoutStatus).toBe('idle');
  });

  it('dispose la vue active : positions et zones appliquées, chaque nœud reste dans sa zone', async () => {
    const { vm, engine, ids } = setup();
    const before = vm.getSnapshot();
    engine.result = ok(spreadLayout(ids));
    const release = engine.hold();

    const running = vm.autoLayout();
    expect(vm.getSnapshot().layoutStatus).toBe('running');
    release();
    await running;

    expect(engine.calls).toHaveLength(1);
    expect(engine.calls[0]?.nodes).toBe(before.nodes);
    expect(geometry(vm)).toEqual(spreadLayout(ids));
    expect(vm.getSnapshot()).toMatchObject({
      layoutStatus: 'idle',
      nodeZones: before.nodeZones,
      dirty: true,
    });
  });

  it('annule toute la disposition en une seule étape', async () => {
    const { vm, engine, ids } = setup();
    const before = geometry(vm);
    engine.result = ok(spreadLayout(ids));
    await vm.autoLayout();

    vm.undo();
    expect(geometry(vm)).toEqual(before);
    vm.redo();
    expect(geometry(vm)).toEqual(spreadLayout(ids));
  });

  it('n’ajoute pas d’étape quand une seconde disposition ne change rien', async () => {
    const { vm, engine, ids } = setup();
    const before = geometry(vm);
    engine.result = ok(spreadLayout(ids));
    await vm.autoLayout();
    const laidOut = vm.getProject();
    await vm.autoLayout();

    expect(vm.getProject()).toBe(laidOut);
    vm.undo();
    expect(geometry(vm)).toEqual(before);
  });

  it('signale l’échec du moteur sans modifier le schéma, puis l’efface à la disposition suivante', async () => {
    const { vm, engine, ids } = setup();
    const project = vm.getProject();
    engine.result = err('LAYOUT_FAILED');
    await vm.autoLayout();

    expect(vm.getProject()).toBe(project);
    expect(vm.getSnapshot().layoutStatus).toBe('error');

    engine.result = ok(spreadLayout(ids));
    await vm.autoLayout();
    expect(vm.getSnapshot().layoutStatus).toBe('idle');
  });

  it('ignore une disposition demandée pendant la précédente', async () => {
    const { vm, engine } = setup();
    const release = engine.hold();
    const first = vm.autoLayout();
    await vm.autoLayout();
    release();
    await first;
    expect(engine.calls).toHaveLength(1);
  });

  it('applique la disposition à la vue demandée même si l’utilisateur change de vue entre-temps', async () => {
    const { vm, engine, ids } = setup();
    engine.result = ok(spreadLayout(ids));
    const release = engine.hold();
    const running = vm.autoLayout();
    vm.setActiveView('functional');
    release();
    await running;

    expect(vm.getSnapshot()).toMatchObject({ activeView: 'functional', nodes: [] });
    vm.setActiveView('network');
    expect(geometry(vm)).toEqual(spreadLayout(ids));
  });

  describe('demande de recadrage (fitRequest)', () => {
    it('démarre à zéro', () => {
      expect(setup().vm.getSnapshot().fitRequest).toBe(0);
    });

    it('augmente à chaque disposition appliquée à la vue affichée', async () => {
      const { vm, engine, ids } = setup();
      engine.result = ok(spreadLayout(ids));
      await vm.autoLayout();
      expect(vm.getSnapshot().fitRequest).toBe(1);

      vm.undo();
      await vm.autoLayout();
      expect(vm.getSnapshot().fitRequest).toBe(2);
    });

    it('ne change pas quand le moteur échoue', async () => {
      const { vm, engine } = setup();
      engine.result = err('LAYOUT_FAILED');
      await vm.autoLayout();
      expect(vm.getSnapshot().fitRequest).toBe(0);
    });

    it('ne change pas quand une disposition ne déplace rien', async () => {
      const { vm, engine, ids } = setup();
      engine.result = ok(spreadLayout(ids));
      await vm.autoLayout();
      await vm.autoLayout();
      expect(vm.getSnapshot().fitRequest).toBe(1);
    });

    it('ne change pas quand la disposition s’applique à une vue qui n’est plus affichée', async () => {
      const { vm, engine, ids } = setup();
      engine.result = ok(spreadLayout(ids));
      const release = engine.hold();
      const running = vm.autoLayout();
      vm.setActiveView('functional');
      release();
      await running;
      expect(vm.getSnapshot().fitRequest).toBe(0);

      vm.setActiveView('network');
      expect(vm.getSnapshot().fitRequest).toBe(0);
    });

    it('ne change pas avec les autres commandes : déplacement, ajout, annulation, rétablissement', async () => {
      const { vm, engine, ids } = setup();
      engine.result = ok(spreadLayout(ids));
      await vm.autoLayout();

      vm.moveNode(ids[0] ?? '', { x: 900, y: 900 });
      vm.addNode('router', { x: 40, y: 40 });
      vm.addZone('site', { x: 0, y: 0, width: 2000, height: 2000 });
      vm.undo();
      vm.redo();
      vm.setActiveView('functional');
      expect(vm.getSnapshot().fitRequest).toBe(1);
    });
  });
});
