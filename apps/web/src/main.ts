import { mountApp } from '@asit/ui-react';
import { composeApp } from './compose';

const container = document.getElementById('root');
if (!container) throw new Error('Élément #root introuvable');

mountApp(container, composeApp(window.localStorage));
