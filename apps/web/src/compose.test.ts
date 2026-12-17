import { describe, expect, it } from 'vitest';
import { composeApp } from './compose';

describe('composeApp (racine de composition web)', () => {
  it('compose la coquille sur la plateforme web, écran des projets', () => {
    expect(composeApp().getSnapshot()).toEqual({
      platform: 'web',
      screen: 'projects',
      projectId: null,
    });
  });
});
