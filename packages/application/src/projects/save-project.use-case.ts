import type { Project } from '@asit/domain';
import type { Clock, ProjectRepository } from '../ports';

export class SaveProjectUseCase {
  constructor(
    private readonly repository: ProjectRepository,
    private readonly clock: Clock,
  ) {}

  /** Enregistre le projet daté du jour de l'enregistrement et renvoie la version enregistrée. */
  async execute(project: Project): Promise<Project> {
    const now = this.clock.now().toISOString();
    const saved = { ...project, meta: { ...project.meta, date: now.slice(0, 10) } };
    await this.repository.save(saved, now);
    return saved;
  }
}
