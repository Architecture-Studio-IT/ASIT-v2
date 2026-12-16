import { describe, expect, it, vi } from 'vitest';
import { ViewModel } from './view-model';

class CounterViewModel extends ViewModel<{ count: number }> {
  constructor() {
    super({ count: 0 });
  }
  increment(): void {
    this.setState({ count: this.getSnapshot().count + 1 });
  }
  noop(): void {
    this.setState(this.getSnapshot());
  }
}

describe('ViewModel', () => {
  it('notifie les abonnés à chaque changement d’état', () => {
    const vm = new CounterViewModel();
    const listener = vi.fn();
    vm.subscribe(listener);
    vm.increment();
    expect(vm.getSnapshot()).toEqual({ count: 1 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('ne notifie pas quand l’état est inchangé (même référence)', () => {
    const vm = new CounterViewModel();
    const listener = vi.fn();
    vm.subscribe(listener);
    vm.noop();
    expect(listener).not.toHaveBeenCalled();
  });

  it('retourne la même référence tant que rien ne change', () => {
    const vm = new CounterViewModel();
    expect(vm.getSnapshot()).toBe(vm.getSnapshot());
  });

  it('cesse de notifier après désabonnement et dispose', () => {
    const vm = new CounterViewModel();
    const a = vi.fn();
    const b = vi.fn();
    const unsubscribe = vm.subscribe(a);
    vm.subscribe(b);
    unsubscribe();
    vm.increment();
    expect(a).not.toHaveBeenCalled();
    expect(b).toHaveBeenCalledTimes(1);
    vm.dispose();
    vm.increment();
    expect(b).toHaveBeenCalledTimes(1);
  });
});
