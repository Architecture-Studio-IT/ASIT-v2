import { err, ok, type Result } from '@asit/domain';

/** Version du format du document de schéma (document Yjs et instantané JSON). */
export const DIAGRAM_SCHEMA_VERSION = 1;

export type SchemaVersionError = 'UNSUPPORTED_SCHEMA_VERSION';

export const checkSchemaVersion = (version: number): Result<number, SchemaVersionError> =>
  version === DIAGRAM_SCHEMA_VERSION ? ok(version) : err('UNSUPPORTED_SCHEMA_VERSION');
