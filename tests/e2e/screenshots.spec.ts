import { test } from '@playwright/test'
import catalog from '../../src/data/catalog.json' with { type: 'json' }

// No verifica nada: deja capturas a 360, 768 y 1280 px en test-results/screens para mirarlas a ojo.
const product = catalog.products.find(
  (p) => p.isVisible && p.images.length > 1,
)!
const pages: Array<[string, string]> = [
  ['home', '/'],
  ['categoria', `/categoria/${catalog.categories[1].slug}`],
  ['producto', `/producto/${product.slug}`],
  ['vacio', '/?q=zzzzzz'],
]

for (const [name, url] of pages) {
  test(`captura ${name}`, async ({ page }, info) => {
    await page.goto(url)
    await page.getByRole('heading', { level: 1 }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({
      path: `test-results/screens/${info.project.name}-${name}.png`,
      fullPage: true,
    })
    // Recorte de arriba, a tamaño real, para poder leer los detalles.
    const { width } = page.viewportSize()!
    await page.screenshot({
      path: `test-results/screens/${info.project.name}-${name}-top.png`,
      fullPage: true,
      clip: { x: 0, y: 0, width, height: 1500 },
    })
  })
}
