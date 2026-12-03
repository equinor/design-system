import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

/**
 * The beta TypeScript tokens are only in `@equinor/eds-tokens`' exports map
 * when a beta is published, so the import name the apps use is pointed at
 * the files in the repository. vitest.config.ts and tsconfig.json resolve it
 * the same way.
 */
export const tokenAlias = {
  find: /^@equinor\/eds-tokens\/next\/ts\/(.*)$/,
  replacement: fileURLToPath(
    new URL('../../packages/eds-tokens/src/tokens/ts/$1.ts', import.meta.url),
  ),
}

/**
 * Builds the plugin into one file, dist/code.js. Figma runs it in a sandbox
 * without modules, so the output is a single IIFE compiled down to ES2017.
 */
export default defineConfig({
  resolve: { alias: [tokenAlias] },
  build: {
    outDir: fileURLToPath(new URL('./dist', import.meta.url)),
    emptyOutDir: true,
    target: 'es2017',
    minify: false,
    lib: {
      entry: fileURLToPath(new URL('./src/plugin/code.ts', import.meta.url)),
      formats: ['iife'],
      name: 'edsReactNativeCodegen',
      fileName: () => 'code.js',
    },
  },
})
