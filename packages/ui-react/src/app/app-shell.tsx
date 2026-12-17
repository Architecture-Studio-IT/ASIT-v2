import { toCssVariables } from '@asit/design-tokens';
import type { AppViewModel } from '@asit/presenters';
import { EditorScreen } from '../editor/editor-screen';
import type { CSSProperties } from 'react';
import { useViewModel } from '../bindings/use-view-model';
import { messages } from '../i18n/messages.fr';
import './app.css';

const tokenStyle = toCssVariables() as CSSProperties;

export function AppShell({ viewModel }: { viewModel: AppViewModel }) {
  const snapshot = useViewModel(viewModel);
  return (
    <div className="app-shell" style={tokenStyle} data-platform={snapshot.platform}>
      <header className="app-shell__header">
        <h1 className="app-shell__title">{messages.appTitle}</h1>
        <p className="app-shell__platform">{messages.platform[snapshot.platform]}</p>
      </header>
      <main className="app-shell__main" data-screen={snapshot.screen}>
        {snapshot.editor ? (
          <EditorScreen key={snapshot.projectId} editor={snapshot.editor} />
        ) : (
          <div className="projects">
            <h2>{messages.screens.projects}</h2>
            <button onClick={() => viewModel.openEditor()}>
              <span aria-hidden="true">＋</span>
              {messages.create}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
