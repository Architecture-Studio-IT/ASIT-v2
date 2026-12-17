import { createEmptyProject, err, ok, type DiagramView, type Project } from '@asit/domain';
import { describe, expect, it } from 'vitest';
import { FakePngRasterizer, FakeSvgRenderer, InMemoryFileSaver } from '../../../test-kit/src';
import { ExportDiagramUseCase } from './export-diagram.use-case';

const norvane = (meta: Partial<Project['meta']> = {}): Project => {
  const project = createEmptyProject({
    id: 'p',
    name: 'Norvane',
    author: 'A. Martin',
    date: '2026-12-18',
  });
  return {
    ...project,
    meta: { ...project.meta, title: 'Réseau Norvane', version: '1.2', ...meta },
  };
};

function setup() {
  const renderer = new FakeSvgRenderer();
  const rasterizer = new FakePngRasterizer();
  const saver = new InMemoryFileSaver();
  return {
    renderer,
    rasterizer,
    saver,
    useCase: new ExportDiagramUseCase(renderer, rasterizer, saver),
  };
}

describe('ExportDiagramUseCase', () => {
  it('rend la vue une fois et enregistre le SVG sans rastériser', async () => {
    const { renderer, rasterizer, saver, useCase } = setup();
    const project = norvane();
    const result = await useCase.execute(project, 'network', 'svg');
    expect(result).toEqual(
      ok({ fileName: 'reseau-norvane-reseau-v1.2.svg', mimeType: 'image/svg+xml' }),
    );
    expect(renderer.calls).toEqual([{ project, view: 'network' }]);
    expect(rasterizer.calls).toEqual([]);
    expect(saver.files).toEqual([
      {
        fileName: 'reseau-norvane-reseau-v1.2.svg',
        mimeType: 'image/svg+xml',
        data: '<svg>network</svg>',
      },
    ]);
  });

  it('rastérise le SVG rendu à l’échelle 2 puis enregistre le PNG', async () => {
    const { renderer, rasterizer, saver, useCase } = setup();
    const result = await useCase.execute(norvane(), 'network', 'png');
    expect(result).toEqual(
      ok({ fileName: 'reseau-norvane-reseau-v1.2.png', mimeType: 'image/png' }),
    );
    expect(renderer.calls).toHaveLength(1);
    expect(rasterizer.calls).toEqual([{ svg: '<svg>network</svg>', scale: 2 }]);
    expect(saver.files).toEqual([
      { fileName: 'reseau-norvane-reseau-v1.2.png', mimeType: 'image/png', data: rasterizer.png },
    ]);
  });

  it.each<[DiagramView, string]>([
    ['network', 'reseau'],
    ['functional', 'fonctionnel'],
  ])('nomme le fichier d’après la vue %s', async (view, slug) => {
    const { renderer, useCase } = setup();
    const result = await useCase.execute(norvane(), view, 'svg');
    expect(result.ok && result.value.fileName).toBe(`reseau-norvane-${slug}-v1.2.svg`);
    expect(renderer.calls[0]?.view).toBe(view);
  });

  it.each([
    ['', 'schema-reseau-v1.2.svg'],
    ['  ¡!  ', 'schema-reseau-v1.2.svg'],
    ['SI Agence : Lyon/Paris', 'si-agence-lyon-paris-reseau-v1.2.svg'],
    ['Été 2027 — Siège', 'ete-2027-siege-reseau-v1.2.svg'],
  ])('met le titre « %s » en kebab-case', async (title, fileName) => {
    const result = await setup().useCase.execute(norvane({ title }), 'network', 'svg');
    expect(result.ok && result.value.fileName).toBe(fileName);
  });

  it('nettoie la version des caractères interdits dans un nom de fichier', async () => {
    const result = await setup().useCase.execute(
      norvane({ version: ' 2.0/rc 1 ' }),
      'network',
      'svg',
    );
    expect(result.ok && result.value.fileName).toBe('reseau-norvane-reseau-v2.0-rc-1.svg');
  });

  it('n’enregistre rien quand la rastérisation échoue', async () => {
    const { rasterizer, saver, useCase } = setup();
    rasterizer.result = err('RASTER_FAILED');
    expect(await useCase.execute(norvane(), 'network', 'png')).toEqual(err('RASTER_FAILED'));
    expect(saver.files).toEqual([]);
  });

  it('remonte l’échec de l’écriture du fichier', async () => {
    const { saver, useCase } = setup();
    saver.failing = true;
    expect(await useCase.execute(norvane(), 'network', 'svg')).toEqual(err('SAVE_FAILED'));
  });
});
