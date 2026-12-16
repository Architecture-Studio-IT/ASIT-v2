import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/main.ts'],
  format: 'esm',
  platform: 'node',
  target: 'node24',
  outDir: 'dist',
  clean: true,
  // Les paquets internes sont consommés en source TypeScript : on les embarque dans le bundle.
  noExternal: [/^@asit\//],
});
