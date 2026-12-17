import { err, ok, type DiagramView, type Project, type Result } from '@asit/domain';
import type { FileSaver, PngRasterizer, SvgRenderer } from '../ports';

export type ExportFormat = 'svg' | 'png';
export type ExportErrorCode = 'RASTER_FAILED' | 'SAVE_FAILED';

export interface ExportedFile {
  readonly fileName: string;
  readonly mimeType: string;
}

/** Facteur d'agrandissement du PNG : net une fois inséré dans un document ou une présentation. */
export const PNG_SCALE = 2;

const MIME_TYPES = { svg: 'image/svg+xml', png: 'image/png' } as const satisfies Record<
  ExportFormat,
  string
>;

const VIEW_SLUGS = { network: 'reseau', functional: 'fonctionnel' } as const satisfies Record<
  DiagramView,
  string
>;

const UNTITLED_SLUG = 'schema';

/** Minuscules sans accents ; toute suite d'autres caractères que `keep` devient un tiret. */
const slugify = (text: string, keep: RegExp): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .split('')
    .map((char) => (keep.test(char) ? char : '-'))
    .join('')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

/** `<titre en kebab-case>-<vue>-v<version>.<extension>` (titre vide → `schema`). */
const exportFileName = (project: Project, view: DiagramView, format: ExportFormat): string => {
  const title = slugify(project.meta.title, /[a-z0-9]/) || UNTITLED_SLUG;
  const version = slugify(project.meta.version, /[a-z0-9.]/);
  return `${title}-${VIEW_SLUGS[view]}-v${version}.${format}`;
};

export class ExportDiagramUseCase {
  constructor(
    private readonly renderer: SvgRenderer,
    private readonly rasterizer: PngRasterizer,
    private readonly saver: FileSaver,
  ) {}

  /** Rend la vue depuis le modèle, la convertit si besoin, puis enregistre le fichier. */
  async execute(
    project: Project,
    view: DiagramView,
    format: ExportFormat,
  ): Promise<Result<ExportedFile, ExportErrorCode>> {
    const svg = this.renderer.render(project, view);
    let data: string | Uint8Array = svg;
    if (format === 'png') {
      const png = await this.rasterizer.toPng(svg, PNG_SCALE);
      if (!png.ok) return png;
      data = png.value;
    }
    const file = { fileName: exportFileName(project, view, format), mimeType: MIME_TYPES[format] };
    const saved = await this.saver.save(file.fileName, file.mimeType, data);
    return saved.ok ? ok(file) : err(saved.error);
  }
}
