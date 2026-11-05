import { defineConfig, devices } from '@playwright/test'

// Tests e2e: levanta `npm run dev` y recorre la app en Chromium, a 360 px (celular), 768 px (tablet) y 1280 px (escritorio).
// Con BASE_URL=https://... corre la misma suite contra la versión publicada, sin levantar nada.
const baseURL = process.env.BASE_URL ?? 'http://localhost:5173'
// Los specs del panel (admin-*) necesitan la identidad simulada de access.dev: solo corren en local. Contra la
// versión publicada, Access los mandaría al login (eso lo comprueba access.spec.ts).
const local = /\/\/(localhost|127\.0\.0\.1)\b/.test(baseURL)
// SLOW_NETWORK=1 (fixtures.ts) simula la red de un celular: todo tarda más en llegar.
const slow = !!process.env.SLOW_NETWORK

const desktop = {
  ...devices['Desktop Chrome'],
  viewport: { width: 1280, height: 800 },
}

// Los tests que escriben datos desde el panel corren primero, de a uno y en escritorio (cada proyecto espera al
// anterior): los demás proyectos leen el mismo catálogo y no deben verlo cambiar a mitad de camino.
const adminProjects = [
  { name: 'admin', testMatch: /admin-categories.spec.ts/, use: desktop },
  {
    name: 'admin-productos',
    testMatch: /admin-products.spec.ts/,
    dependencies: ['admin'],
    use: desktop,
  },
  {
    name: 'admin-flujo',
    testMatch: /admin-flow.spec.ts/,
    dependencies: ['admin-productos'],
    use: desktop,
  },
  {
    name: 'admin-config',
    testMatch: /admin-settings.spec.ts/,
    dependencies: ['admin-flujo'],
    use: desktop,
  },
]

// En local, los de ancho de pantalla esperan a los del panel; contra producción no hay panel que esperar.
const byViewport = {
  dependencies: local ? ['admin-config'] : [],
  testIgnore: local
    ? /admin-(categories|products|flow|settings).spec.ts/
    : /admin-/,
}

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Los datos llegan por la API (red + Worker + D1): 10 s en vez de 5 para que una máquina cargada no dé falsos fallos.
  expect: { timeout: slow ? 30_000 : 10_000 },
  timeout: slow ? 120_000 : 30_000,
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    ...(local ? adminProjects : []),
    {
      name: 'celular',
      ...byViewport,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 360, height: 780 },
        hasTouch: true,
      },
    },
    {
      name: 'tablet',
      ...byViewport,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 768, height: 1024 },
        hasTouch: true,
      },
    },
    { name: 'escritorio', ...byViewport, use: desktop },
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
