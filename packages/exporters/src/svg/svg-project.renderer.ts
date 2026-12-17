import type { SvgRenderer } from '@asit/application';
import type { DiagramView, Project } from '@asit/domain';
import { renderProjectSvg } from './render-project-svg';

/** Adaptateur du port `SvgRenderer` : moteur SVG en TypeScript pur, sans DOM (DEC-0013). */
export class SvgProjectRenderer implements SvgRenderer {
  render(project: Project, view: DiagramView): string {
    return renderProjectSvg(project, view);
  }
}
