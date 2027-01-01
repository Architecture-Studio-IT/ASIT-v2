import { SaveProjectUseCase } from '@asit/application';
import { createEmptyProject, linkPath, ok, type Point, type Project } from '@asit/domain';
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

const P1 = { x: 160, y: 96 };
const P2 = { x: 160, y: 208 };
const P3 = { x: -160, y: 208 };

function setup(waypoints?: readonly Point[]) {
  const empty = createEmptyProject({ id: 'p', name: 'p', author: '', date: '2027-01-01' });
  const node = (id: string, y: number) =>
    ({ id, type: 'server', label: id, position: { x: 0, y } }) as const;
  const project: Project = {
    ...empty,
    network: {
      view: 'network',
      nodes: [node('a', 0), node('b', 304)],
      links: [
        {
          id: 'l',
          from: 'a',
          to: 'b',
          direction: 'none',
          style: 'solid',
          ...(waypoints && { waypoints }),
        },
      ],
      zones: [],
    },
  };
  const layoutEngine = new FakeLayoutEngine();
  const vm = new EditorViewModel({
    project,
    ids: new SequentialIds('n'),
    saveProject: new SaveProjectUseCase(
      new InMemoryProjectRepository(),
      new FixedClock(new Date(0)),
    ),
    exportDiagram: fakeExportDiagram(),
    scheduler: new ManualScheduler(),
    layoutEngine,
  });
  const points = (index = 0) => vm.getSnapshot().links[index]?.waypoints;
  return { vm, points, layoutEngine };
}

describe('points de passage d’un lien', () => {
  it('ajoute un point au rang demandé, en une étape annulable', () => {
    const { vm, points } = setup([P1, P3]);
    vm.addWaypoint('l', 1, P2);
    expect(points()).toEqual([P1, P2, P3]);
    vm.undo();
    expect(points()).toEqual([P1, P3]);
  });

  it('retire un point sur trois sans changer l’ordre des autres', () => {
    const { vm, points } = setup([P1, P2, P3]);
    vm.removeWaypoint('l', 1);
    expect(points()).toEqual([P1, P3]);
    vm.undo();
    expect(points()).toEqual([P1, P2, P3]);
  });

  it('regroupe les déplacements successifs d’un point, pas ceux de deux points', () => {
    const { vm, points } = setup([P1, P2]);
    for (const x of [176, 192, 208]) vm.moveWaypoint('l', 0, { x, y: 96 });
    vm.moveWaypoint('l', 1, { x: 320, y: 208 });
    vm.undo();
    expect(points()).toEqual([{ x: 208, y: 96 }, P2]);
    vm.undo();
    expect(points()).toEqual([P1, P2]);
    expect(vm.getSnapshot().canUndo).toBe(false);
  });

  it('supprimer le dernier point ou réinitialiser rend le parcours automatique', () => {
    const { vm } = setup([P1]);
    vm.removeWaypoint('l', 0);
    expect(vm.getSnapshot().links[0]).not.toHaveProperty('waypoints');
    vm.undo();
    vm.resetWaypoints('l');
    expect(vm.getSnapshot().links[0]).not.toHaveProperty('waypoints');
    vm.undo();
    expect(vm.getSnapshot().links[0]?.waypoints).toEqual([P1]);
  });

  it('ne crée pas d’étape annulable quand rien ne change', () => {
    const { vm } = setup([P1]);
    vm.moveWaypoint('l', 0, P1);
    vm.moveWaypoint('l', 4, P2);
    vm.removeWaypoint('l', 4);
    vm.addWaypoint('inconnu', 0, P1);
    vm.insertWaypoint('inconnu');
    expect(vm.getSnapshot().canUndo).toBe(false);
  });

  it('insère un point sur le tracé sans le changer', () => {
    const { vm, points } = setup();
    const path = () => {
      const { links, nodes } = vm.getSnapshot();
      const [link] = links;
      const [from, to] = nodes;
      if (!link || !from || !to) throw new Error('schéma incomplet');
      return linkPath(link, from, to).path;
    };
    const before = path();
    vm.insertWaypoint('l');
    vm.insertWaypoint('l');
    expect(points()).toHaveLength(2);
    expect(path()).toBe(before);
  });

  it('les points suivent quand les deux extrémités bougent ensemble, sinon restent en place', () => {
    const { vm, points } = setup([P1]);
    vm.moveElements({ a: { x: 32, y: 16 }, b: { x: 32, y: 320 } });
    expect(points()).toEqual([{ x: 192, y: 112 }]);
    vm.undo();
    expect(points()).toEqual([P1]);
    vm.moveElements({ a: { x: 32, y: 16 } });
    expect(points()).toEqual([P1]);
  });

  it('la disposition automatique efface les points, en une étape annulable', async () => {
    const { vm, points, layoutEngine } = setup([P1, P2]);
    layoutEngine.result = ok({ positions: { a: { x: 48, y: 0 } }, zoneRects: {} });
    await vm.autoLayout();
    expect(points()).toBeUndefined();
    vm.undo();
    expect(points()).toEqual([P1, P2]);
    expect(vm.getSnapshot().nodes[0]?.position).toEqual({ x: 0, y: 0 });
  });

  it('une copie garde le même parcours, décalé comme ses cartes', () => {
    const { vm, points } = setup([P1]);
    vm.selectAll();
    vm.duplicateSelection();
    expect(points(1)).toEqual([{ x: P1.x + 32, y: P1.y + 32 }]);
  });
});
