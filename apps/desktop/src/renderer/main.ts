import type { AsitDesktopBridge } from '@asit/contracts';
import { mountHome } from '@asit/ui-react';
import { composeHome } from './compose';

declare global {
  interface Window {
    asitDesktop?: AsitDesktopBridge;
  }
}

const container = document.getElementById('root');
if (!container) throw new Error('Élément #root introuvable');

const viewModel = composeHome(window);
mountHome(container, viewModel);
void viewModel.start();
