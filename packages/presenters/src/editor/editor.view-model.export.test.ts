import { ExportDiagramUseCase, SaveProjectUseCase } from '@asit/application';
import { createEmptyProject, err } from '@asit/domain';
import { describe, expect, it } from 'vitest';
import {
  FakeLayoutEngine,
  FakePngRasterizer,
  FakeSvgRenderer,
  FixedClock,
  InMemoryFileSaver,
  InMemoryProjectRepository,
  ManualScheduler,
  SequentialIds,
} from '../../../test-kit/src';
import { EditorViewModel } from '../index';

function setup() {
  const renderer = new FakeSvgRenderer();
  const rasterizer = new FakePngRasterizer();
  const saver = new InMemoryFileSaver();
  const project = createEmptyProject({
    id: 'p',
    name: 'Réseau Norvane',
    author: '',
    date: '2026-12-18',
  });
  const vm = new EditorViewModel({
    project: { ...project, meta: { ...project.meta, version: '1.2' } },
    ids: new SequentialIds('n'),
    saveProject: new SaveProjectUseCase(
      new InMemoryProjectRepository(),
      new FixedClock(new Date(0)),
    ),
    exportDiagram: new ExportDiagramUseCase(renderer, rasterizer, saver),
    layoutEngine: new FakeLayoutEngine(),
    scheduler: new ManualScheduler(),
  });
  return { vm, renderer, rasterizer, saver };
}

describe('EditorViewModel : export du schéma', () => {
  it('démarre sans export en cours', () => {
    const { exportStatus, exportError, exportedFileName } = setup().vm.getSnapshot();
    expect({ exportStatus, exportError, exportedFileName }).toEqual({
      exportStatus: 'idle',
      exportError: undefined,
      exportedFileName: undefined,
    });
  });

  it('exporte la vue active en SVG en passant par « exporting » puis « done »', async () => {
    const { vm, saver } = setup();
    const exporting = vm.exportActiveView('svg');
    expect(vm.getSnapshot().exportStatus).toBe('exporting');
    await exporting;
    expect(vm.getSnapshot()).toMatchObject({
      exportStatus: 'done',
      exportedFileName: 'reseau-norvane-reseau-v1.2.svg',
    });
    expect(saver.files.map((file) => file.fileName)).toEqual(['reseau-norvane-reseau-v1.2.svg']);
  });

  it('exporte la vue fonctionnelle quand elle est active', async () => {
    const { vm, renderer, saver } = setup();
    vm.setActiveView('functional');
    await vm.exportActiveView('png');
    expect(renderer.calls.map((call) => call.view)).toEqual(['functional']);
    expect(saver.files[0]?.fileName).toBe('reseau-norvane-fonctionnel-v1.2.png');
  });

  it('exporte la version courante du schéma, modifications non enregistrées comprises', async () => {
    const { vm, renderer } = setup();
    vm.addNode('server', { x: 0, y: 0 });
    await vm.exportActiveView('svg');
    expect(renderer.calls[0]?.project).toBe(vm.getProject());
  });

  it('expose le code d’erreur puis efface l’erreur au nouvel export réussi', async () => {
    const { vm, rasterizer, saver } = setup();
    rasterizer.result = err('RASTER_FAILED');
    await vm.exportActiveView('png');
    expect(vm.getSnapshot()).toMatchObject({ exportStatus: 'error', exportError: 'RASTER_FAILED' });
    expect(saver.files).toEqual([]);
    await vm.exportActiveView('svg');
    expect(vm.getSnapshot()).toMatchObject({ exportStatus: 'done', exportError: undefined });
  });

  it('ignore un second export lancé pendant le premier', async () => {
    const { vm, renderer } = setup();
    const first = vm.exportActiveView('svg');
    await vm.exportActiveView('png');
    await first;
    expect(renderer.calls).toHaveLength(1);
  });

  it('conserve l’état de l’export pendant l’édition', async () => {
    const { vm } = setup();
    await vm.exportActiveView('svg');
    vm.addNode('server', { x: 0, y: 0 });
    expect(vm.getSnapshot().exportStatus).toBe('done');
  });
});
