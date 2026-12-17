import { buildNorvaneSample, type Project } from '@asit/domain';
import type { Clock, IdGenerator, ProjectRepository } from '../ports';

/** Crée et enregistre un nouvel exemplaire du projet d'exemple « Groupe Norvane ». */
export class CreateSampleProjectUseCase {
  constructor(
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
    private readonly repository: ProjectRepository,
  ) {}

  async execute(): Promise<Project> {
    const now = this.clock.now().toISOString();
    const project = buildNorvaneSample({ id: this.ids.next(), date: now.slice(0, 10) });
    await this.repository.save(project, now);
    return project;
  }
}
