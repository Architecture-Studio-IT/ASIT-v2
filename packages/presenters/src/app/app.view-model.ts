import type { IdGenerator, Clock } from '@asit/application';
import { createEmptyProject } from '@asit/domain';
import { EditorViewModel } from '../editor/editor.view-model';
import { ViewModel } from '../core/view-model';

export type AppPlatform = 'web' | 'desktop';
export type AppScreen = 'projects' | 'editor';

export interface AppSnapshot {
  readonly platform: AppPlatform;
  readonly screen: AppScreen;
  readonly projectId: string | null;
  readonly editor?: EditorViewModel;
}

/** Coquille de l'application : quel écran est affiché (codes uniquement, jamais de texte). */
export class AppViewModel extends ViewModel<AppSnapshot> {
  constructor(private readonly deps: { platform: AppPlatform; ids: IdGenerator; clock: Clock }) {
    super({ platform: deps.platform, screen: 'projects', projectId: null });
  }

  openEditor(projectId = this.deps.ids.next()): void {
    const current = this.getSnapshot();
    if (current.screen === 'editor' && current.projectId === projectId) return;
    const project = createEmptyProject({
      id: projectId,
      name: '',
      author: '',
      date: this.deps.clock.now().toISOString().slice(0, 10),
    });
    const editor = new EditorViewModel({ project, ids: this.deps.ids });
    this.setState({ platform: current.platform, screen: 'editor', projectId, editor });
  }

  closeEditor(): void {
    const current = this.getSnapshot();
    if (current.screen === 'projects') return;
    this.setState({ platform: current.platform, screen: 'projects', projectId: null });
  }
}
