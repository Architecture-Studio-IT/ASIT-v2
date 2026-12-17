import type { AsitDesktopBridge } from '@asit/contracts';
import { mountApp } from '@asit/ui-react';
import { composeApp } from './compose';

declare global {
  interface Window {
    asitDesktop?: AsitDesktopBridge;
  }
}

const container = document.getElementById('root');
if (!container) throw new Error('Élément #root introuvable');

mountApp(container, composeApp(window));
