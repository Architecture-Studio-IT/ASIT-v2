import type {
  KeyValueStore,
  ProjectReadError,
  ProjectRepository,
  ProjectSummary,
} from '@asit/application';
import { err, parseProject, serializeProject, type Project, type Result } from '@asit/domain';

const INDEX_KEY = 'asit.projects.index';
const projectKey = (id: string) => `asit.project.${id}`;
// KeyValueStore ne permet pas de retirer une clé : ce marqueur remplace tout son contenu.
const DELETED = '{"deleted":true}';

const isSummary = (value: unknown): value is ProjectSummary =>
  typeof value === 'object' &&
  value !== null &&
  'id' in value &&
  typeof value.id === 'string' &&
  'name' in value &&
  typeof value.name === 'string' &&
  'updatedAt' in value &&
  typeof value.updatedAt === 'string' &&
  Number.isFinite(Date.parse(value.updatedAt));

export class KeyValueProjectRepository implements ProjectRepository {
  constructor(private readonly store: KeyValueStore) {}

  private async readIndex(): Promise<ProjectSummary[]> {
    const raw = await this.store.get(INDEX_KEY);
    if (raw === null) return [];
    try {
      const entries: unknown = JSON.parse(raw);
      return Array.isArray(entries) ? entries.filter(isSummary) : [];
    } catch {
      return [];
    }
  }

  async list(): Promise<ProjectSummary[]> {
    const entries = await this.readIndex();
    return entries.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  }

  async get(id: string): Promise<Result<Project, ProjectReadError>> {
    const raw = await this.store.get(projectKey(id));
    if (raw === null || raw === DELETED) return err('NOT_FOUND');
    const parsed = parseProject(raw);
    if (!parsed.ok && parsed.error === 'SCHEMA_VERSION_UNSUPPORTED') {
      return err('PROJECT_TOO_RECENT');
    }
    if (!parsed.ok || parsed.value.id !== id) return err('PROJECT_CORRUPTED');
    return parsed;
  }

  async save(project: Project, updatedAt: string): Promise<void> {
    const { id, meta } = project;
    const existing = await this.get(id);
    if (!existing.ok && existing.error === 'PROJECT_TOO_RECENT') throw new Error(existing.error);
    await this.store.set(projectKey(id), serializeProject(project));
    await this.updateIndex(id, { id, name: meta.name, updatedAt });
  }

  async delete(id: string): Promise<void> {
    await this.store.set(projectKey(id), DELETED);
    await this.updateIndex(id);
  }

  private async updateIndex(id: string, summary?: ProjectSummary): Promise<void> {
    const entries = (await this.readIndex()).filter((entry) => entry.id !== id);
    if (summary) entries.push(summary);
    await this.store.set(INDEX_KEY, JSON.stringify(entries));
  }
}
