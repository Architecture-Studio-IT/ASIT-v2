import { createEmptyProject, type NewProjectInput, type Project } from '@asit/domain';
import type { Clock, IdGenerator } from '../ports';

export class CreateProjectUseCase {
  constructor(
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  execute({ name, author }: Pick<NewProjectInput, 'name' | 'author'>): Project {
    return createEmptyProject({
      id: this.ids.next(),
      name,
      author,
      date: this.clock.now().toISOString().slice(0, 10),
    });
  }
}
