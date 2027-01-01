import { err, ok, type Result } from '../result';

export type JsonObject = Readonly<Record<string, unknown>>;

/**
 * Transforme un projet de la version n en projet de la version n + 1. Fonction pure, appliquée avant la
 * validation : les données reçues n'ont pas encore été vérifiées.
 */
export type ProjectMigration = (project: JsonObject) => JsonObject;

/** L'élément d'indice i fait passer de la version i + 1 à la version i + 2 : ajouter à la fin, ne rien retirer. */
export const PROJECT_MIGRATIONS: readonly ProjectMigration[] = [
  // 1 → 2 : points de passage facultatifs sur les liens (`waypoints`), rien à convertir.
  (project) => project,
];

/**
 * Amène un projet à la version que produit la chaîne (nombre de migrations + 1). Un projet déjà à jour est rendu
 * tel quel ; un projet plus récent est refusé ; une migration qui échoue sur des données abîmées donne INVALID_SHAPE.
 */
export const migrateProject = (
  raw: JsonObject,
  migrations: readonly ProjectMigration[] = PROJECT_MIGRATIONS,
): Result<JsonObject, 'INVALID_SHAPE' | 'SCHEMA_VERSION_UNSUPPORTED'> => {
  const version = raw['schemaVersion'];
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return err('INVALID_SHAPE');
  }
  if (version > migrations.length + 1) return err('SCHEMA_VERSION_UNSUPPORTED');
  try {
    return ok(
      migrations.slice(version - 1).reduce<JsonObject>(
        (project, migrate, index) => ({
          ...migrate(project),
          schemaVersion: version + index + 1,
        }),
        raw,
      ),
    );
  } catch {
    return err('INVALID_SHAPE');
  }
};
