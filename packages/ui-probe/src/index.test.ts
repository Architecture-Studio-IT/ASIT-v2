import { ViewModel, type HomeSnapshot } from '@asit/presenters';
import { describe, expect, it } from 'vitest';
import { mountTextUi } from './index';

class StubHome extends ViewModel<HomeSnapshot> {
  constructor() {
    super({ status: 'loading', platform: 'web' });
  }
  show(next: HomeSnapshot): void {
    this.setState(next);
  }
}

describe('ui-probe : une seconde UI se branche sur presenters sans React', () => {
  it('rend chaque instantané du view-model en texte', () => {
    const vm = new StubHome();
    const ui = mountTextUi(vm);
    vm.show({ status: 'ready', platform: 'web', visitCount: 2 });
    vm.show({ status: 'error', platform: 'web', errorCode: 'INVALID_COUNTER' });
    expect(ui.lines).toEqual(['[web] loading', '[web] visits=2', '[web] error=INVALID_COUNTER']);
  });

  it('cesse d’écouter après démontage', () => {
    const vm = new StubHome();
    const ui = mountTextUi(vm);
    ui.unmount();
    vm.show({ status: 'ready', platform: 'web', visitCount: 1 });
    expect(ui.lines).toEqual(['[web] loading']);
  });
});
