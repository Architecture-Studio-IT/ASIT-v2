import { err, ok, type Result } from '@asit/domain';

/** Taille maximale d'un fichier importé (10 Mo, cf. architecture §3.7). */
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024;

export type ImportFormat = 'csv' | 'xlsx';
export type ImportFileError = 'FILE_TOO_LARGE' | 'UNSUPPORTED_FORMAT';

/** Seuls les CSV et XLSX sont acceptés, dans la limite de taille. */
export const checkImportFile = (file: {
  name: string;
  size: number;
}): Result<ImportFormat, ImportFileError> => {
  const extension = file.name.toLowerCase().split('.').pop();
  if (extension !== 'csv' && extension !== 'xlsx') return err('UNSUPPORTED_FORMAT');
  if (file.size > MAX_IMPORT_BYTES) return err('FILE_TOO_LARGE');
  return ok(extension);
};
