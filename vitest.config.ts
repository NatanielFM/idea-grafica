import { defineConfig } from 'vitest/config'
import { cloudflareTest } from '@cloudflare/vitest-plugin'

// Config aparte de vite.config.ts para no levantar el plugin de Cloudflare en los tests.
// Dos proyectos: lógica pura en Node y el Worker dentro del runtime de Workers (workerd), con sus bindings.
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
        },
      },
      {
        plugins: [
          cloudflareTest({ wrangler: { configPath: './wrangler.jsonc' } }),
        ],
        test: { name: 'worker', include: ['worker/**/*.test.ts'] },
      },
    ],
  },
})
