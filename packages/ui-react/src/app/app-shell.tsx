import { toCssVariables } from '@asit/design-tokens';
import type { AppSnapshot, ReadableViewModel } from '@asit/presenters';
import type { CSSProperties } from 'react';
import { useViewModel } from '../bindings/use-view-model';
import { messages } from '../i18n/messages.fr';
import './app.css';

const tokenStyle = toCssVariables() as CSSProperties;

export function AppShell({ viewModel }: { viewModel: ReadableViewModel<AppSnapshot> }) {
  const snapshot = useViewModel(viewModel);
  return (
    <div className="app-shell" style={tokenStyle} data-platform={snapshot.platform}>
      <header className="app-shell__header">
        <h1 className="app-shell__title">{messages.appTitle}</h1>
        <p className="app-shell__platform">{messages.platform[snapshot.platform]}</p>
      </header>
      <main className="app-shell__main" data-screen={snapshot.screen}>
        <h2 className="app-shell__screen-title">{messages.screens[snapshot.screen]}</h2>
      </main>
    </div>
  );
}
