import { expect, test } from '@playwright/test'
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

// Carrito con 3 productos (uno sin precio, uno con "Desde"), un detalle escrito y el error de nombre a la vista.
test('captura carrito', async ({ page }, info) => {
  const picks = [
    ...catalog.products
      .filter((p) => p.isVisible && p.price !== null && p.priceFrom)
      .slice(0, 1),
    ...catalog.products
      .filter((p) => p.isVisible && p.price !== null && !p.priceFrom)
      .slice(0, 1),
    ...catalog.products
      .filter((p) => p.isVisible && p.price === null)
      .slice(0, 1),
  ]
  await page.goto('/')
  for (const p of picks)
    await page
      .getByRole('button', {
        name: `Agregar ${p.name} al carrito`,
        exact: true,
      })
      .first()
      .click()
  await page.locator('[data-cart-button]').click()
  const drawer = page.getByRole('dialog', { name: 'Tu pedido' })
  await drawer.getByText('Agregar detalle de personalización').first().click()
  await drawer
    .getByLabel(/^Detalle de personalización de/)
    .first()
    .fill('tonos pastel, con el nombre Sofía')
  await drawer
    .getByRole('button', { name: 'Confirmar pedido por WhatsApp' })
    .click()
  await expect(drawer.getByText('Escribí tu nombre')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400) // termina el deslizamiento del panel
  await page.screenshot({
    path: `test-results/screens/${info.project.name}-carrito.png`,
  })
})
