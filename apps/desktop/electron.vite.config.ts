import { defineConfig } from 'electron-vite';
import { resolve } from 'node:path';

const input = (file: string) => ({ index: resolve(file) });

export default defineConfig({
  main: { build: { outDir: 'out/main', rollupOptions: { input: input('src/main/index.ts') } } },
  preload: {
    build: { outDir: 'out/preload', rollupOptions: { input: input('src/preload/index.ts') } },
  },
  renderer: {
    root: 'src/renderer',
    build: { outDir: 'out/renderer', rollupOptions: { input: input('src/renderer/index.html') } },
  },
});
