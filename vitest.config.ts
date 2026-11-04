import { defineConfig } from 'vitest/config'

// Config aparte de vite.config.ts para no levantar el plugin de Cloudflare en los tests.
export default defineConfig({
  test: { include: ['src/**/*.test.ts', 'worker/**/*.test.ts'] },
})
