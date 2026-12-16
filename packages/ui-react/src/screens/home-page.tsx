import type { HomeSnapshot, ReadableViewModel } from '@asit/presenters';
import { toCssVariables } from '@asit/design-tokens';
import type { CSSProperties } from 'react';
import { useViewModel } from '../bindings/use-view-model';
import { messages } from '../i18n/messages.fr';

const tokenStyle = toCssVariables() as CSSProperties;

export function HomePage({ viewModel }: { viewModel: ReadableViewModel<HomeSnapshot> }) {
  const snapshot = useViewModel(viewModel);
  return (
    <main style={tokenStyle} data-platform={snapshot.platform}>
      <h1>{messages.appTitle}</h1>
      <p>{messages.platform[snapshot.platform]}</p>
      {snapshot.status === 'loading' && <p role="status">{messages.loading}</p>}
      {snapshot.status === 'ready' && <p role="status">{messages.visit(snapshot.visitCount)}</p>}
      {snapshot.status === 'error' && <p role="alert">{messages.errors[snapshot.errorCode]}</p>}
    </main>
  );
}
