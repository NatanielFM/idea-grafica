import catalog from '../../src/data/catalog.json' with { type: 'json' }
import { expect, test, type Page } from './fixtures.ts'

// Lo que cuenta el Resumen del panel: al tocar "Consultar" y "Confirmar pedido", la tienda avisa a /api/events.
// Contra producción el aviso no llega al Worker (fixtures.ts), pero igual se ve qué se mandó.
const visible = catalog.products.filter((p) => p.isVisible)
const product = visible.find((p) => p.price !== null && p.minQuantity === 1)!
const other = visible.find(
  (p) => p.id !== product.id && p.price !== null && p.minQuantity === 1,
)!

const nextEvent = (page: Page) =>
  page.waitForRequest(
    (r) => r.method() === 'POST' && r.url().endsWith('/api/events'),
  )
const consult = (page: Page, name: string) =>
  page
    .getByRole('link', {
      name: `Consultar por WhatsApp sobre ${name} (se abre en una pestaña nueva)`,
    })
    .first()

test.beforeEach(async ({ context }) => {
  // WhatsApp no se abre de verdad.
  await context.route('https://wa.me/**', (route) =>
    route.fulfill({ body: 'ok' }),
  )
})

test('Consultar (en la tarjeta y en la página del producto) avisa una consulta de ese producto', async ({
  page,
}) => {
  await page.goto('/')
  const [fromCard] = await Promise.all([
    nextEvent(page),
    consult(page, product.name).click(),
  ])
  expect(fromCard.postDataJSON()).toEqual({
    type: 'inquiry',
    productIds: [product.id],
  })

  await page.goto(`/producto/${product.slug}`)
  const [fromPage] = await Promise.all([
    nextEvent(page),
    consult(page, product.name).click(),
  ])
  expect(fromPage.postDataJSON()).toEqual({
    type: 'inquiry',
    productIds: [product.id],
  })
})

test('Confirmar pedido avisa un pedido con todos los productos del carrito', async ({
  page,
}) => {
  await page.goto('/')
  for (const p of [product, other])
    await page
      .getByRole('button', {
        name: `Agregar ${p.name} al carrito`,
        exact: true,
      })
      .first()
      .click()
  await page.locator('[data-cart-button]').click()
  const drawer = page.getByRole('dialog', { name: 'Tu pedido' })
  await drawer.getByLabel('Tu nombre').fill('Ana')
  const [event] = await Promise.all([
    nextEvent(page),
    drawer
      .getByRole('button', { name: 'Confirmar pedido por WhatsApp' })
      .click(),
  ])
  expect(event.postDataJSON()).toEqual({
    type: 'order',
    productIds: [product.id, other.id],
  })
})
