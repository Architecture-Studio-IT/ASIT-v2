import { mountHome } from '@asit/ui-react';
import { composeHome } from './compose';

const container = document.getElementById('root');
if (!container) throw new Error('Élément #root introuvable');

const viewModel = composeHome(window.localStorage);
mountHome(container, viewModel);
void viewModel.start();
