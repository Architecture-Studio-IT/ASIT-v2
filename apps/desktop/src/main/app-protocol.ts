import { isAbsolute, join, normalize, relative, sep } from 'node:path';

export const APP_SCHEME = 'app';
export const APP_HOST = 'asit';
export const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;

/**
 * CSP du renderer empaqueté. `blob:` en `img-src` : l'export PNG charge le SVG généré dans une `Image`
 * depuis une URL de Blob avant de le rastériser.
 */
export const APP_CONTENT_SECURITY_POLICY =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:";

/**
 * Convertit une URL `app://asit/<chemin>` en chemin de fichier sous `rendererRoot`.
 * Renvoie null si l'hôte est inconnu ou si le chemin sort du dossier du renderer (traversée).
 */
export const resolveAppFile = (rawUrl: string, rendererRoot: string): string | null => {
  const url = new URL(rawUrl);
  if (url.protocol !== `${APP_SCHEME}:` || url.hostname !== APP_HOST) return null;
  const pathname = decodeURIComponent(url.pathname);
  const target = normalize(join(rendererRoot, pathname === '/' ? 'index.html' : pathname));
  const rel = relative(rendererRoot, target);
  if (rel === '' || rel.startsWith('..') || isAbsolute(rel) || rel.split(sep).includes('..'))
    return null;
  return target;
};
