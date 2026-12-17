import type { AppSnapshot, ReadableViewModel } from '@asit/presenters';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell } from './app/app-shell';

/** Monte l'UI React dans `container` ; seuls les `main.*` des apps appellent cette fonction. */
export function mountApp(
  container: HTMLElement,
  viewModel: ReadableViewModel<AppSnapshot>,
): () => void {
  const root = createRoot(container);
  root.render(
    <StrictMode>
      <AppShell viewModel={viewModel} />
    </StrictMode>,
  );
  return () => root.unmount();
}
