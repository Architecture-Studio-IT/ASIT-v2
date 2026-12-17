import type { Project } from '@asit/domain';
import type { Clock, ProjectRepository } from '../ports';

export class SaveProjectUseCase {
  constructor(
    private readonly repository: ProjectRepository,
    private readonly clock: Clock,
  ) {}

  execute(project: Project): Promise<void> {
    return this.repository.save(project, this.clock.now().toISOString());
  }
}
