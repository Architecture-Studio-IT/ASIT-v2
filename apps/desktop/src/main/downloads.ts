import { join } from 'node:path';

const FALLBACK_FILE_NAME = 'export';

/**
 * Chemin d'enregistrement d'un téléchargement dans un dossier imposé (tests e2e).
 * Seul le dernier segment du nom proposé est gardé : le fichier ne sort jamais de `downloadDir`.
 */
export const resolveDownloadPath = (downloadDir: string, suggestedName: string): string => {
  const baseName = suggestedName.split(/[\\/]/).pop() ?? '';
  const fileName =
    baseName === '' || baseName === '.' || baseName === '..' ? FALLBACK_FILE_NAME : baseName;
  return join(downloadDir, fileName);
};
