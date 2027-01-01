import { describe, expect, it } from 'vitest';
import { CURRENT_SCHEMA_VERSION } from './project';
import { migrateProject, PROJECT_MIGRATIONS, type ProjectMigration } from './project-migrations';

/** Chaîne fictive 1 → 2 → 3 : la vraie chaîne est vide tant que le format est en version 1. */
const chain: readonly ProjectMigration[] = [
  ({ title, ...rest }) => ({ ...rest, name: title }),
  (project) => ({ ...project, tags: [] }),
];

describe('migrateProject', () => {
  it('applique les migrations dans l’ordre jusqu’à la dernière version', () => {
    expect(migrateProject({ schemaVersion: 1, title: 'SI', extra: true }, chain)).toEqual({
      ok: true,
      value: { schemaVersion: 3, name: 'SI', extra: true, tags: [] },
    });
  });

  it('part de la version du projet, pas du début de la chaîne', () => {
    expect(migrateProject({ schemaVersion: 2, name: 'SI', title: 'gardé' }, chain)).toEqual({
      ok: true,
      value: { schemaVersion: 3, name: 'SI', title: 'gardé', tags: [] },
    });
  });

  it('donne le même résultat appliquée deux fois et ne modifie pas son entrée', () => {
    const source = Object.freeze({ schemaVersion: 1, title: 'SI' });
    const once = migrateProject(source, chain);
    expect(once.ok && migrateProject(once.value, chain)).toEqual(once);
    expect(source).toEqual({ schemaVersion: 1, title: 'SI' });
  });

  it('refuse une version plus récente que la chaîne', () => {
    expect(migrateProject({ schemaVersion: 4 }, chain)).toEqual({
      ok: false,
      error: 'SCHEMA_VERSION_UNSUPPORTED',
    });
  });

  it.each([undefined, null, '1', 0, -1, 1.5, Number.NaN])(
    'refuse la version invalide %s',
    (schemaVersion) => {
      expect(migrateProject({ schemaVersion }, chain)).toEqual({
        ok: false,
        error: 'INVALID_SHAPE',
      });
    },
  );

  it('transforme en INVALID_SHAPE l’échec d’une migration sur des données abîmées', () => {
    const failing: ProjectMigration = () => {
      throw new TypeError('champ absent');
    };
    expect(migrateProject({ schemaVersion: 1 }, [failing])).toEqual({
      ok: false,
      error: 'INVALID_SHAPE',
    });
  });

  it('mène exactement à la version courante du format', () => {
    expect(PROJECT_MIGRATIONS).toHaveLength(CURRENT_SCHEMA_VERSION - 1);
  });
});
