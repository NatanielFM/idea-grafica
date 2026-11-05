import { defineConfig } from 'vitest/config'
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'

// Config aparte de vite.config.ts para no levantar el plugin de Cloudflare en los tests.
// Dos proyectos: lógica pura en Node y el Worker dentro del runtime de Workers (workerd), con sus bindings.
// Las migraciones de D1 se leen acá (Node) y se aplican a la base de prueba en worker/test/setup.ts.
const migrations = await readD1Migrations('./worker/db/migrations')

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
          cloudflareTest({
            wrangler: { configPath: './wrangler.jsonc' },
            miniflare: { bindings: { TEST_MIGRATIONS: migrations } },
          }),
        ],
        test: {
          name: 'worker',
          include: ['worker/**/*.test.ts'],
          setupFiles: ['./worker/test/setup.ts'],
        },
      },
    ],
  },
})
