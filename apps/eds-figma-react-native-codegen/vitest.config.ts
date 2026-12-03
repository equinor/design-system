import { defineConfig } from 'vitest/config'
import { tokenAlias } from './vite.config'

export default defineConfig({
  resolve: { alias: [tokenAlias] },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
})
