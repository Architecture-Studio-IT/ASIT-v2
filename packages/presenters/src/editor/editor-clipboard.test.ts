import { SaveProjectUseCase } from '@asit/application';
import { createEmptyProject, validateProject, type Diagram, type Project } from '@asit/domain';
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
import { COPY_OFFSET, EditorClipboard } from './editor-clipboard';

const node = (id: string, x: number) =>
  ({ id, type: 'server', label: id, position: { x, y: 0 }, ip: '10.0.0.1' }) as const;
const link = (id: string, from: string, to: string) =>
  ({ id, from, to, direction: 'forward', style: 'solid', protocol: 'HTTPS' }) as const;
const rect = { x: -100, y: -100, width: 800, height: 300 };
const network: Diagram = {
  view: 'network',
  nodes: [node('a', 0), node('b', 200), node('c', 400), node('d', 600)],
  links: [link('ab', 'a', 'b'), link('bc', 'b', 'c'), link('cd', 'c', 'd')],
  zones: [
    { id: 'z', kind: 'site', label: 'Site', rect },
    {
      id: 'y',
      kind: 'dmz',
      label: 'DMZ',
      rect: { x: 0, y: -50, width: 100, height: 100 },
      parentId: 'z',
    },
  ],
};
const project = (id: string, diagram?: Diagram): Project => {
  const empty = createEmptyProject({ id, name: id, author: '', date: '2027-01-01' });
  return diagram ? { ...empty, network: diagram } : empty;
};
const ids = new SequentialIds('n');
const editor = (opened = project('p', network), clipboard?: EditorClipboard) =>
  new EditorViewModel({
    project: opened,
    ids,
    saveProject: new SaveProjectUseCase(
      new InMemoryProjectRepository(),
      new FixedClock(new Date(0)),
    ),
    exportDiagram: fakeExportDiagram(),
    layoutEngine: new FakeLayoutEngine(),
    scheduler: new ManualScheduler(),
    ...(clipboard && { clipboard }),
  });
const allIds = (vm: EditorViewModel) => {
  const { nodes, links, zones } = vm.getSnapshot();
  return [...nodes, ...links, ...zones].map(({ id }) => id);
};

describe('copier, couper, coller et dupliquer', () => {
  it('colle trois éléments liés avec leurs liens internes et de nouveaux identifiants', () => {
    const vm = editor();
    vm.select(['a', 'b', 'c']);
    expect(vm.copySelection()).toBe(true);
    expect(vm.paste().ok).toBe(true);
    const { nodes, links, selection } = vm.getSnapshot();
    const copies = nodes.slice(4);
    expect(copies.map(({ label, position }) => [label, position])).toEqual([
      ['a', { x: COPY_OFFSET, y: COPY_OFFSET }],
      ['b', { x: 200 + COPY_OFFSET, y: COPY_OFFSET }],
      ['c', { x: 400 + COPY_OFFSET, y: COPY_OFFSET }],
    ]);
    const [a, b, c] = copies.map(({ id }) => id);
    // Le lien c → d, dont une extrémité n'est pas copiée, est laissé de côté.
    expect(links.slice(3)).toMatchObject([
      { from: a, to: b, protocol: 'HTTPS' },
      { from: b, to: c, protocol: 'HTTPS' },
    ]);
    expect(new Set(allIds(vm)).size).toBe(allIds(vm).length);
    expect(selection).toEqual([...copies, ...links.slice(3)].map(({ id }) => id));
    expect(validateProject(vm.getProject()).ok).toBe(true);
  });

  it('annule et refait un collage en une seule étape', () => {
    const vm = editor();
    vm.select(['a', 'b', 'z']);
    vm.copySelection();
    vm.paste();
    const pasted = vm.getProject();
    vm.undo();
    expect(vm.getProject().network).toBe(network);
    expect(vm.getSnapshot().canUndo).toBe(false);
    vm.redo();
    expect(vm.getProject()).toBe(pasted);
  });

  it('décale chaque collage successif', () => {
    const vm = editor();
    vm.select(['a']);
    vm.copySelection();
    vm.paste();
    vm.paste();
    const positions = vm.getSnapshot().nodes.slice(4);
    expect(positions.map(({ position }) => position.x)).toEqual([COPY_OFFSET, 2 * COPY_OFFSET]);
  });

  it('coupe en une étape, puis recolle à la place d’origine', () => {
    const vm = editor();
    vm.select(['a', 'b']);
    vm.cutSelection();
    expect(vm.getSnapshot().nodes.map(({ id }) => id)).toEqual(['c', 'd']);
    vm.paste();
    expect(vm.getSnapshot().nodes.slice(2)).toMatchObject([
      { label: 'a', position: { x: 0, y: 0 } },
      { label: 'b', position: { x: 200, y: 0 } },
    ]);
    vm.undo();
    vm.undo();
    expect(vm.getProject().network).toBe(network);
  });

  it('recalcule le parent des zones copiées', () => {
    const clipboard = new EditorClipboard();
    const vm = editor(undefined, clipboard);
    vm.select(['z', 'y']);
    vm.copySelection();
    const target = editor(project('q'), clipboard);
    target.paste();
    const [outer, inner] = target.getSnapshot().zones;
    expect(outer?.id).not.toBe('z');
    expect(inner?.parentId).toBe(outer?.id);
    vm.select(['y']);
    vm.duplicateSelection();
    expect(vm.getSnapshot().zones.at(-1)?.rect).toEqual({
      x: COPY_OFFSET,
      y: COPY_OFFSET - 50,
      width: 100,
      height: 100,
    });
  });

  it('duplique sans toucher au presse-papiers', () => {
    const vm = editor();
    vm.select(['a']);
    vm.copySelection();
    vm.select(['c', 'd']);
    vm.duplicateSelection();
    expect(
      vm
        .getSnapshot()
        .nodes.slice(4)
        .map(({ label }) => label),
    ).toEqual(['c', 'd']);
    expect(vm.getSnapshot().links).toHaveLength(4);
    vm.paste();
    expect(vm.getSnapshot().nodes.at(-1)?.label).toBe('a');
  });

  it('garde le contenu copié quand la sélection n’a ni nœud ni zone', () => {
    const vm = editor();
    vm.select(['a']);
    vm.copySelection();
    vm.select(['ab']);
    vm.cutSelection();
    vm.duplicateSelection();
    expect(vm.getSnapshot().links).toHaveLength(3);
    expect(vm.getSnapshot().canUndo).toBe(false);
    vm.paste();
    expect(vm.getSnapshot().nodes.at(-1)?.label).toBe('a');
  });

  it('colle dans un autre projet, centré sur la vue et aligné sur la grille', () => {
    const clipboard = new EditorClipboard();
    const source = editor(undefined, clipboard);
    source.select(['a', 'b']);
    source.copySelection();
    const target = editor(project('q'), clipboard);
    target.paste({ x: 1000, y: 505 });
    expect(target.getSnapshot().nodes.map(({ position }) => position)).toEqual([
      { x: 896, y: 512 },
      { x: 1096, y: 512 },
    ]);
    expect(target.getSnapshot().links).toHaveLength(1);
    expect(allIds(target).some((id) => allIds(source).includes(id))).toBe(false);
    expect(validateProject(target.getProject()).ok).toBe(true);
  });

  it('refuse de coller dans l’autre vue, sans changer le projet', () => {
    const vm = editor();
    expect(vm.paste()).toEqual({ ok: false, error: 'CLIPBOARD_EMPTY' });
    expect(vm.getSnapshot().pasteRefused).toBe(false);
    vm.select(['a']);
    vm.copySelection();
    vm.setActiveView('functional');
    expect(vm.paste()).toEqual({ ok: false, error: 'CLIPBOARD_OTHER_VIEW' });
    expect(vm.getSnapshot()).toMatchObject({ pasteRefused: true, dirty: false, canUndo: false });
    vm.setActiveView('network');
    expect(vm.getSnapshot().pasteRefused).toBe(false);
  });
});

describe('opérations groupées', () => {
  it('sélectionne tout, puis supprime en une étape', () => {
    const vm = editor();
    vm.selectAll();
    expect(vm.getSnapshot().selection).toHaveLength(9);
    vm.deleteSelection();
    expect(allIds(vm)).toEqual([]);
    vm.undo();
    expect(vm.getProject().network).toBe(network);
  });

  it('déplace nœuds et zones ensemble, en une étape', () => {
    const vm = editor();
    vm.moveElements({ a: { x: 16, y: 16 }, y: { x: 2000, y: 0 } });
    vm.moveElements({ y: { x: 2016, y: 0 }, a: { x: 32, y: 16 } });
    const { nodes, zones } = vm.getSnapshot();
    expect(nodes[0]?.position).toEqual({ x: 32, y: 16 });
    expect(zones[1]?.rect).toEqual({ x: 2016, y: 0, width: 100, height: 100 });
    expect(zones[1]?.parentId).toBeUndefined();
    vm.undo();
    expect(vm.getProject().network).toBe(network);
  });

  it('ignore un déplacement sans effet ou sans élément connu', () => {
    const vm = editor();
    vm.moveElements({ a: { x: 0, y: 0 } });
    vm.moveElements({ inconnu: { x: 5, y: 5 } });
    expect(vm.getSnapshot().canUndo).toBe(false);
  });
});
