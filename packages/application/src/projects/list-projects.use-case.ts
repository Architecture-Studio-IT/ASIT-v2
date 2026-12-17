import type { ProjectRepository, ProjectSummary } from '../ports';

export class ListProjectsUseCase {
  constructor(private readonly repository: ProjectRepository) {}

  execute(): Promise<ProjectSummary[]> {
    return this.repository.list();
  }
}
