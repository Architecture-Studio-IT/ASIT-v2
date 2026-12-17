import { createEmptyProject } from '@asit/domain';
import { describe, expect, it } from 'vitest';
import { EditorHistory } from './editor-history';

const initial = createEmptyProject({ id: 'p', name: 'Test', author: '', date: '2026-12-17' });
const revision = (version: number) => ({
  ...initial,
  meta: { ...initial.meta, version: String(version) },
});

describe('EditorHistory', () => {
  it('conserve les 100 dernières étapes et s’arrête aux bornes', () => {
    const history = new EditorHistory(initial);
    history.undo();
    expect(history.project).toBe(initial);
    for (let i = 1; i <= 101; i++) history.commit(revision(i));
    for (let i = 0; i < 100; i++) history.undo();
    expect(history.project).toEqual(revision(1));
    expect(history.canUndo).toBe(false);
    expect(history.canRedo).toBe(true);
  });

  it('sépare deux nœuds et abandonne la branche refaisable après une édition', () => {
    const history = new EditorHistory(initial);
    history.commit(revision(1), 'a');
    history.commit(revision(2), 'a');
    history.commit(revision(3), 'b');
    history.undo();
    expect(history.project).toEqual(revision(2));
    history.commit(revision(4), 'a');
    history.redo();
    expect(history.project).toEqual(revision(4));
    expect(history.canRedo).toBe(false);
    history.undo();
    history.undo();
    expect(history.project).toBe(initial);
  });
});
