import AxeBuilder from '@axe-core/playwright'
import { test as base, expect, type Page } from '@playwright/test'

// Lo mismo que @playwright/test, con dos agregados que usan todos los specs (importan de acá):
// - SLOW_NETWORK=1 simula la red del celular de Lighthouse: 1,6 Mbps de bajada, 750 kbps de subida y 150 ms
//   de ida y vuelta (Chrome DevTools Protocol, solo Chromium). Sirve para correr la suite contra producción.
// - expectAccessible(page): revisa la página con axe (reglas WCAG 2.2 A y AA) y falla si encuentra algo.
export * from '@playwright/test'

export const test = base.extend({
  page: async ({ page }, provide) => {
    if (process.env.SLOW_NETWORK) {
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 150,
        downloadThroughput: (1.6 * 1024 * 1024) / 8,
        uploadThroughput: (750 * 1024) / 8,
      })
    }
    await provide(page)
  },
})

export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  // El mensaje dice qué regla y qué elementos, para no tener que abrir el reporte.
  expect(
    violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`,
    ),
  ).toEqual([])
}
