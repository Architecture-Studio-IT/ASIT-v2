import { AppViewModel } from '@asit/presenters';
import { describe, expect, it } from 'vitest';
import { mountTextUi } from './index';

describe('ui-probe : une seconde UI se branche sur presenters sans React', () => {
  it('rend chaque instantané du view-model en texte', () => {
    const vm = new AppViewModel({ platform: 'web' });
    const ui = mountTextUi(vm);
    vm.openEditor('p1');
    vm.closeEditor();
    expect(ui.lines).toEqual(['[web] projects', '[web] editor project=p1', '[web] projects']);
  });

  it('cesse d’écouter après démontage', () => {
    const vm = new AppViewModel({ platform: 'desktop' });
    const ui = mountTextUi(vm);
    ui.unmount();
    vm.openEditor('p1');
    expect(ui.lines).toEqual(['[desktop] projects']);
  });
});
