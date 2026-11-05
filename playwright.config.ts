import { defineConfig, devices } from '@playwright/test'

// Tests e2e: levanta `npm run dev` y recorre la app en Chromium, a 360 px (celular), 768 px (tablet) y 1280 px (escritorio).
// Con BASE_URL=https://... corre la misma suite contra la versión publicada, sin levantar nada.
const baseURL = process.env.BASE_URL ?? 'http://localhost:5173'

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Los datos llegan por la API (red + Worker + D1): 10 s en vez de 5 para que una máquina cargada no dé falsos fallos.
  expect: { timeout: 10_000 },
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    {
      // Los tests que escriben datos desde el panel corren primero y solos, en escritorio: los demás proyectos
      // leen el mismo catálogo y no deben verlo cambiar a mitad de camino (dependencies los hace esperar).
      name: 'admin',
      testMatch: /admin-(categories|products|flow).spec.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'celular',
      dependencies: ['admin'],
      testIgnore: /admin-(categories|products|flow).spec.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 360, height: 780 },
        hasTouch: true,
      },
    },
    {
      name: 'tablet',
      dependencies: ['admin'],
      testIgnore: /admin-(categories|products|flow).spec.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 768, height: 1024 },
        hasTouch: true,
      },
    },
    {
      name: 'escritorio',
      dependencies: ['admin'],
      testIgnore: /admin-(categories|products|flow).spec.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        // La tienda lee de la API, que lee de la D1 local: se migra y se siembra desde catalog.json antes de levantar.
        command:
          'npm run db:migrate:local && npm run db:seed:local && npm run dev -- --port 5173 --strictPort',
        url: 'http://localhost:5173',
        reuseExistingServer: !process.env.CI,
      },
})
