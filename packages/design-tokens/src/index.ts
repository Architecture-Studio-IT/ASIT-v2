export { NODE_SYMBOLS, ZONE_STROKES } from './node-symbols';
/** Jetons de design (source unique des couleurs et espacements ; les maquettes se reportent ici). */
export const tokens = {
  color: {
    background: '#f7f5ef',
    foreground: '#1b2430',
    accent: '#1f5fbf',
    danger: '#b3261e',
  },
  space: { sm: '0.5rem', md: '1rem', lg: '2rem' },
} as const;

type Tokens = typeof tokens;

/** Aplatit les jetons en variables CSS : `{ '--color-accent': '#1f5fbf', … }`. */
export const toCssVariables = (source: Tokens = tokens): Record<string, string> =>
  Object.fromEntries(
    Object.entries(source).flatMap(([group, values]) =>
      Object.entries(values).map(([name, value]) => [`--${group}-${name}`, value] as const),
    ),
  );
