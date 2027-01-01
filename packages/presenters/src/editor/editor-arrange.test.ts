import { SaveProjectUseCase } from '@asit/application';
import { createEmptyProject, type DiagramNode, type Project, type Zone } from '@asit/domain';
import { describe, expect, it } from 'vitest';
import {
  fakeExportDiagram,
  FakeLayoutEngine,
  FixedClock,
  InMemoryProjectRepository,
  ManualScheduler,
  SequentialIds,
} from '../../../test-kit/src';
import { EditorViewModel, NODE_SIZE, type Alignment } from '../index';

const node = (id: string, x: number, y = 0): DiagramNode => ({
  id,
  type: 'server',
  label: id,
  position: { x, y },
});
const zone: Zone = {
  id: 'z',
  kind: 'site',
  label: 'Site',
  rect: { x: 1000, y: 300, width: 400, height: 200 },
};
const editor = (nodes: DiagramNode[], zones: Zone[] = []) => {
  const empty = createEmptyProject({ id: 'p', name: 'Test', author: '', date: '2027-01-01' });
  const project: Project = { ...empty, network: { view: 'network', nodes, links: [], zones } };
  const vm = new EditorViewModel({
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
  vm.selectAll();
  return vm;
};
const positions = (vm: EditorViewModel) => vm.getSnapshot().nodes.map(({ position }) => position);

describe('aligner', () => {
  // Encombrement commun : x de -96 à 1400, y de -32 à 500.
  it.each<[Alignment, { x: number; y: number }[], { x: number; y: number }]>([
    [
      'left',
      [
        { x: 0, y: 0 },
        { x: 0, y: 100 },
      ],
      { x: -96, y: 300 },
    ],
    [
      'center',
      [
        { x: 652, y: 0 },
        { x: 652, y: 100 },
      ],
      { x: 452, y: 300 },
    ],
    [
      'right',
      [
        { x: 1304, y: 0 },
        { x: 1304, y: 100 },
      ],
      { x: 1000, y: 300 },
    ],
    [
      'top',
      [
        { x: 0, y: 0 },
        { x: 300, y: 0 },
      ],
      { x: 1000, y: -32 },
    ],
    [
      'middle',
      [
        { x: 0, y: 234 },
        { x: 300, y: 234 },
      ],
      { x: 1000, y: 134 },
    ],
    [
      'bottom',
      [
        { x: 0, y: 468 },
        { x: 300, y: 468 },
      ],
      { x: 1000, y: 300 },
    ],
  ])('%s : nœuds et zone de tailles différentes, en une étape', (alignment, nodes, corner) => {
    const vm = editor([node('a', 0), node('b', 300, 100)], [zone]);
    const before = vm.getProject();
    vm.alignSelection(alignment);
    expect(positions(vm)).toEqual(nodes);
    expect(vm.getSnapshot().zones[0]?.rect).toEqual({ ...zone.rect, ...corner });
    vm.undo();
    expect(vm.getProject()).toBe(before);
    expect(vm.getSnapshot().canUndo).toBe(false);
  });

  it('n’agit que sur la sélection et demande deux éléments', () => {
    const vm = editor([node('a', 0), node('b', 300), node('c', 900)]);
    vm.select(['a']);
    expect(vm.getSnapshot().canAlign).toBe(false);
    vm.alignSelection('right');
    expect(vm.getSnapshot().canUndo).toBe(false);
    vm.select(['a', 'b']);
    expect(vm.getSnapshot()).toMatchObject({ canAlign: true, canDistribute: false });
    vm.alignSelection('right');
    expect(positions(vm).map(({ x }) => x)).toEqual([300, 300, 900]);
  });

  it('décale les nœuds qui se recouvriraient, en gardant leur ordre', () => {
    const vm = editor([node('c', 600), node('a', 0), node('b', 300)]);
    vm.alignSelection('center');
    expect(positions(vm)).toEqual([
      { x: 300, y: 192 },
      { x: 300, y: 0 },
      { x: 300, y: 96 },
    ]);
    const aligned = vm.getProject();
    vm.alignSelection('center');
    expect(vm.getProject()).toBe(aligned);
  });

  it('ne cache pas un nœud sous un autre non sélectionné', () => {
    const vm = editor([node('a', 0), node('b', 300, 400), node('c', 300, 20)]);
    vm.select(['a', 'b']);
    vm.alignSelection('right');
    expect(positions(vm)).toEqual([
      { x: 300, y: 116 },
      { x: 300, y: 400 },
      { x: 300, y: 20 },
    ]);
  });

  it('laisse un nœud dans une zone', () => {
    const vm = editor([node('a', 1200, 400)], [zone]);
    vm.alignSelection('left');
    expect(positions(vm)).toEqual([{ x: 1096, y: 400 }]);
  });
});

describe('répartir', () => {
  it('donne des écarts égaux à cinq éléments, sans bouger les extrêmes', () => {
    const vm = editor([
      node('a', 0),
      node('e', 1210),
      node('b', 210),
      node('d', 800),
      node('c', 430),
    ]);
    vm.distributeSelection('x');
    const xs = positions(vm)
      .map(({ x }) => x)
      .sort((a, b) => a - b);
    expect(xs).toEqual([0, 302.5, 605, 907.5, 1210]);
    const gaps = xs.slice(1).map((x, index) => x - (xs[index] ?? 0) - NODE_SIZE.width);
    expect(new Set(gaps)).toEqual(new Set([110.5]));
    vm.undo();
    expect(vm.getSnapshot().canUndo).toBe(false);
  });

  it('égalise les écarts entre des hauteurs différentes', () => {
    const vm = editor([node('a', 0), node('b', 0, 700)], [zone]);
    vm.distributeSelection('y');
    const { nodes, zones } = vm.getSnapshot();
    const top = zones[0]?.rect.y ?? 0;
    expect(top - ((nodes[0]?.position.y ?? 0) + 32)).toBe(
      (nodes[1]?.position.y ?? 0) - 32 - (top + 200),
    );
  });

  it('ne fait rien à deux éléments, ni quand les écarts sont déjà égaux', () => {
    const vm = editor([node('a', 0), node('b', 300), node('c', 600)]);
    vm.distributeSelection('x');
    vm.select(['a', 'b']);
    vm.distributeSelection('y');
    expect(vm.getSnapshot().canUndo).toBe(false);
  });
});

describe('lignes-guides', () => {
  it('rattrape un petit écart et trace la ligne entre les éléments', () => {
    const vm = editor([node('a', 0), node('b', 500, 400)]);
    const before = vm.getProject();
    const { moves, guides } = vm.snapMoves({ b: { x: 7, y: 400 } });
    expect(moves).toEqual({ b: { x: 0, y: 400 } });
    expect(guides).toEqual([
      { axis: 'x', at: -96, from: -32, to: 432 },
      { axis: 'x', at: 96, from: -32, to: 432 },
      { axis: 'x', at: 0, from: -32, to: 432 },
    ]);
    expect(vm.getProject()).toBe(before);
  });

  it('déplace tout le groupe du même décalage', () => {
    const vm = editor([node('a', 0), node('b', 300, 200), node('c', 1000, 1000)]);
    expect(vm.snapMoves({ a: { x: 5, y: 400 }, c: { x: 1005, y: 1400 } }).moves).toEqual({
      a: { x: 5, y: 400 },
      c: { x: 1005, y: 1400 },
    });
    const { moves } = vm.snapMoves({ a: { x: 306, y: 400 }, c: { x: 1306, y: 1400 } });
    expect(moves).toEqual({ a: { x: 300, y: 400 }, c: { x: 1300, y: 1400 } });
  });

  it('aligne un nœud sur le bord d’une zone', () => {
    const { moves, guides } = editor([node('a', 0)], [zone]).snapMoves({ a: { x: 1093, y: 0 } });
    expect(moves).toEqual({ a: { x: 1096, y: 0 } });
    expect(guides).toEqual([{ axis: 'x', at: 1000, from: -32, to: 500 }]);
  });

  it('n’ajuste rien quand aucun élément n’est proche ou quand tout se déplace', () => {
    const vm = editor([node('a', 0), node('b', 500, 400)]);
    const far = { b: { x: 1200, y: 700 } };
    expect(vm.snapMoves(far)).toEqual({ moves: far, guides: [] });
    const all = { a: { x: 3, y: 3 }, b: { x: 503, y: 403 } };
    expect(vm.snapMoves(all)).toEqual({ moves: all, guides: [] });
  });
});
