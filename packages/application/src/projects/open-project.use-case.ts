import type { ProjectRepository } from '../ports';

export class OpenProjectUseCase {
  constructor(private readonly repository: ProjectRepository) {}

  execute(id: string) {
    return this.repository.get(id);
  }
}
