import { describe, expect, it } from 'vitest';
import { toCssVariables, tokens } from './index';

describe('toCssVariables', () => {
  it('produit une variable CSS par jeton', () => {
    const variables = toCssVariables();
    expect(variables['--color-accent']).toBe(tokens.color.accent);
    expect(variables['--space-md']).toBe(tokens.space.md);
    expect(Object.keys(variables)).toHaveLength(
      Object.keys(tokens.color).length + Object.keys(tokens.space).length,
    );
  });
});
