import { describe, expect, it } from 'vitest';
import projectV1 from './fixtures/project-v1.json';
import projectV2 from './fixtures/project-v2.json';
import { CURRENT_SCHEMA_VERSION } from './project';
import { parseProject, serializeProject } from './project-json';
import { validateProject } from './validate-project';

/**
 * Un projet figé par version du format, `references[n - 1]` étant enregistré en version n. Ne jamais modifier un
 * fichier existant : il représente des projets déjà enregistrés chez les utilisateurs.
 */
const references: readonly { readonly schemaVersion: number }[] = [projectV1, projectV2];

const open = (reference: unknown) => {
  const parsed = parseProject(JSON.stringify(reference));
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.value;
};

describe('projets de référence', () => {
  it('couvre chaque version du format', () => {
    expect(references.map(({ schemaVersion }) => schemaVersion)).toEqual(
      Array.from({ length: CURRENT_SCHEMA_VERSION }, (_, index) => index + 1),
    );
  });

  it.each(references)('ouvre, valide et relit la version $schemaVersion', (reference) => {
    const project = open(reference);
    expect(project.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(validateProject(project).ok).toBe(true);
    expect(parseProject(serializeProject(project))).toEqual({ ok: true, value: project });
  });

  it('ne perd ni ne change aucune donnée enregistrée', () => {
    for (const reference of references) {
      expect(open(reference)).toEqual({ ...reference, schemaVersion: CURRENT_SCHEMA_VERSION });
    }
  });
});
