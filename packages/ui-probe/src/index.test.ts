import { AppViewModel } from '@asit/presenters';
import { describe, expect, it } from 'vitest';
import { fakeEditorPorts, InMemoryProjectRepository, ManualScheduler } from '../../test-kit/src';
import { mountTextUi } from './index';

const deps = () => ({
  ids: { next: () => 'p1' },
  clock: { now: () => new Date(0) },
  repository: new InMemoryProjectRepository(),
  scheduler: new ManualScheduler(),
  ...fakeEditorPorts(),
});
describe('ui-probe : une seconde UI se branche sur presenters sans React', () => {
  it('rend chaque instantané du view-model en texte', async () => {
    const vm = new AppViewModel({ ...deps(), platform: 'web' });
    const ui = mountTextUi(vm);
    await vm.projects.create({ name: 'Agence', author: '' });
    await vm.closeEditor();
    expect(ui.lines).toEqual(['[web] projects', '[web] editor project=p1', '[web] projects']);
  });

  it('cesse d’écouter après démontage', async () => {
    const vm = new AppViewModel({ ...deps(), platform: 'desktop' });
    const ui = mountTextUi(vm);
    ui.unmount();
    await vm.projects.create({ name: 'Agence', author: '' });
    expect(ui.lines).toEqual(['[desktop] projects']);
  });
});
