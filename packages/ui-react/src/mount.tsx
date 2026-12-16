import type { HomeSnapshot, ReadableViewModel } from '@asit/presenters';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HomePage } from './screens/home-page';

/** Monte l'UI React dans `container` ; seuls les `main.*` des apps appellent cette fonction. */
export function mountHome(
  container: HTMLElement,
  viewModel: ReadableViewModel<HomeSnapshot>,
): () => void {
  const root = createRoot(container);
  root.render(
    <StrictMode>
      <HomePage viewModel={viewModel} />
    </StrictMode>,
  );
  return () => root.unmount();
}
