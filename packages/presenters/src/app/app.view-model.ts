import { ViewModel } from '../core/view-model';

export type AppPlatform = 'web' | 'desktop';
export type AppScreen = 'projects' | 'editor';

export interface AppSnapshot {
  readonly platform: AppPlatform;
  readonly screen: AppScreen;
  readonly projectId: string | null;
}

/** Coquille de l'application : quel écran est affiché (codes uniquement, jamais de texte). */
export class AppViewModel extends ViewModel<AppSnapshot> {
  constructor(deps: { platform: AppPlatform }) {
    super({ platform: deps.platform, screen: 'projects', projectId: null });
  }

  openEditor(projectId: string): void {
    const current = this.getSnapshot();
    if (current.screen === 'editor' && current.projectId === projectId) return;
    this.setState({ platform: current.platform, screen: 'editor', projectId });
  }

  closeEditor(): void {
    const current = this.getSnapshot();
    if (current.screen === 'projects') return;
    this.setState({ platform: current.platform, screen: 'projects', projectId: null });
  }
}
