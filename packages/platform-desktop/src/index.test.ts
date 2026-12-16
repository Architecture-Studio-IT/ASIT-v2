import { describe, expect, it } from 'vitest';
import { DesktopKeyValueStore, getDesktopBridge } from './index';

describe('getDesktopBridge', () => {
  it('renvoie null quand le preload n’a rien exposé (navigateur)', () => {
    expect(getDesktopBridge({})).toBeNull();
  });

  it('renvoie le pont exposé', () => {
    const bridge = { getVersion: () => Promise.resolve({ version: '1.0.0' }) };
    expect(getDesktopBridge({ asitDesktop: bridge })).toBe(bridge);
  });
});

describe('DesktopKeyValueStore', () => {
  it('relit ce qui a été écrit', async () => {
    const data = new Map<string, string>();
    const store = new DesktopKeyValueStore({
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
    });
    await store.set('a', 'b');
    expect(await store.get('a')).toBe('b');
    expect(await store.get('z')).toBeNull();
  });
});
