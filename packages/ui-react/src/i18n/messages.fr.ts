/** Tous les textes affichés (les view-models n'émettent que des codes). */
export const messages = {
  appTitle: 'ASIT — Architect Studio IT',
  loading: 'Chargement…',
  visit: (count: number): string => `Visite n° ${count} sur cet appareil`,
  platform: { web: 'Version web', desktop: 'Application de bureau' },
  errors: { INVALID_COUNTER: 'Le compteur local est illisible.' },
} as const;
