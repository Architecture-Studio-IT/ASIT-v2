import { describe, expect, it } from 'vitest';
import { AppViewModel } from './app.view-model';

describe('AppViewModel', () => {
  it('démarre sur l’écran des projets, sans projet ouvert', () => {
    expect(new AppViewModel({ platform: 'web' }).getSnapshot()).toEqual({
      platform: 'web',
      screen: 'projects',
      projectId: null,
    });
  });

  it('conserve la plateforme fournie', () => {
    expect(new AppViewModel({ platform: 'desktop' }).getSnapshot().platform).toBe('desktop');
  });

  it('ouvre l’éditeur sur un projet puis revient aux projets', () => {
    const vm = new AppViewModel({ platform: 'web' });
    vm.openEditor('p1');
    expect(vm.getSnapshot()).toEqual({ platform: 'web', screen: 'editor', projectId: 'p1' });
    vm.closeEditor();
    expect(vm.getSnapshot()).toEqual({ platform: 'web', screen: 'projects', projectId: null });
  });

  it('notifie les abonnés à chaque changement d’écran', () => {
    const vm = new AppViewModel({ platform: 'web' });
    let notifications = 0;
    vm.subscribe(() => notifications++);
    vm.openEditor('p1');
    vm.openEditor('p2');
    vm.closeEditor();
    expect(notifications).toBe(3);
    expect(vm.getSnapshot().projectId).toBeNull();
  });

  it('ne notifie pas quand l’écran ne change pas', () => {
    const vm = new AppViewModel({ platform: 'web' });
    const before = vm.getSnapshot();
    let notifications = 0;
    vm.subscribe(() => notifications++);
    vm.closeEditor();
    vm.openEditor('p1');
    const opened = vm.getSnapshot();
    vm.openEditor('p1');
    expect(notifications).toBe(1);
    expect(vm.getSnapshot()).toBe(opened);
    expect(before).not.toBe(opened);
  });
});
