import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

// En Cloudflare la variable de build vino con barra final y los links salían con "//producto".
test('productUrl no duplica la barra aunque VITE_SITE_URL termine en /', async () => {
  vi.stubEnv('VITE_SITE_URL', 'https://ejemplo.workers.dev/')
  const { SITE_URL, productUrl } = await import('./site')
  expect(SITE_URL).toBe('https://ejemplo.workers.dev')
  expect(productUrl('taza')).toBe('https://ejemplo.workers.dev/producto/taza')
})
