import { describe, expect, it } from 'vitest';
import { composeApp } from './compose';

describe('composeApp (racine de composition desktop)', () => {
  it('se déclare « desktop » quand le preload expose le pont', () => {
    const vm = composeApp({
      asitDesktop: { getVersion: () => Promise.resolve({ version: '1.0.0' }) },
    });
    expect(vm.getSnapshot()).toEqual({ platform: 'desktop', screen: 'projects', projectId: null });
  });

  it('se déclare « web » sans pont (renderer ouvert dans un navigateur)', () => {
    expect(composeApp({}).getSnapshot().platform).toBe('web');
  });
});
