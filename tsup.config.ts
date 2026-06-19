import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  target: 'node18',
  platform: 'node',
  outDir: 'dist',
  clean: true,
  minify: false,
  sourcemap: true,
  splitting: false,
  // Preserve the `#!/usr/bin/env node` shebang from src/index.ts so the
  // built file is directly executable as a CLI / npx bin.
  banner: {},
  shims: true,
});
