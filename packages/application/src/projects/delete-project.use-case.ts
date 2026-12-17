import type { ProjectRepository } from '../ports';

export class DeleteProjectUseCase {
  constructor(private readonly repository: ProjectRepository) {}

  execute(id: string): Promise<void> {
    return this.repository.delete(id);
  }
}
