import { expect, test, type Page } from '@playwright/test'
import catalog from '../../src/data/catalog.json' with { type: 'json' }

// La tienda lee de la API. Estos tests rompen la API a propósito (page.route) para comprobar los estados de error.
const { settings } = catalog
const visible = catalog.products.filter((p) => p.isVisible)
const product = visible.find((p) => p.price !== null && p.minQuantity === 1)!

const errorPanel = (page: Page) => page.getByRole('alert')
const retry = (page: Page) => page.getByRole('button', { name: 'Reintentar' })
const drawer = (page: Page) => page.getByRole('dialog', { name: 'Tu pedido' })

test('con la API caída: error a pantalla completa, WhatsApp y Reintentar que recupera la tienda', async ({
  page,
}) => {
  await page.route('**/api/**', (route) => route.abort('connectionrefused'))
  await page.goto('/')

  await expect(errorPanel(page)).toContainText('no pudimos cargar')
  // Sin settings no hay número en la API: el botón usa el de VITE_WHATSAPP_NUMBER (el mismo de settings).
  await expect(
    errorPanel(page).getByRole('link', { name: 'Consultar por WhatsApp' }),
  ).toHaveAttribute(
    'href',
    new RegExp(`^https://wa\\.me/${settings.whatsappNumber}\\?text=`),
  )

  // La API vuelve: Reintentar carga la tienda sin recargar la página.
  await page.unroute('**/api/**')
  await retry(page).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    settings.heroTitle,
  )
  await expect(errorPanel(page)).toHaveCount(0)
})

test('si solo falla el catálogo: el header sigue, un solo error y Reintentar', async ({
  page,
}) => {
  await page.route('**/api/products**', (route) =>
    route.fulfill({
      status: 500,
      json: { error: { code: 'internal_error', message: 'Falló' } },
    }),
  )
  await page.goto('/')

  await expect(
    page.getByRole('link', { name: settings.businessName }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    settings.heroTitle,
  )
  await expect(errorPanel(page)).toHaveCount(1)
  await expect(retry(page)).toHaveCount(1)
  // Con settings cargados, el botón usa el número de settings.
  await expect(
    errorPanel(page).getByRole('link', { name: 'Consultar por WhatsApp' }),
  ).toBeVisible()

  await page.unroute('**/api/products**')
  await retry(page).click()
  await expect(
    page.locator('#catalogo').getByRole('article').first(),
  ).toBeVisible()
  await expect(errorPanel(page)).toHaveCount(0)
})

test('mientras cargan los productos se ven los esqueletos', async ({
  page,
}) => {
  let release!: () => void
  const gate = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/api/products**', async (route) => {
    await gate
    await route.continue()
  })
  await page.goto('/')

  await expect(
    page.getByRole('status').filter({ hasText: 'Cargando productos' }).first(),
  ).toBeAttached()
  await expect(page.getByRole('article')).toHaveCount(0)
  release()
  await expect(page.getByRole('article').first()).toBeVisible()
  await expect(page.getByText('Cargando productos')).toHaveCount(0)
})

test('un producto que no responde muestra el error en su página', async ({
  page,
}) => {
  await page.route(`**/api/products/${product.slug}`, (route) =>
    route.fulfill({
      status: 500,
      json: { error: { code: 'internal_error', message: 'Falló' } },
    }),
  )
  await page.goto(`/producto/${product.slug}`)
  await expect(errorPanel(page)).toBeVisible()
  await page.unroute(`**/api/products/${product.slug}`)
  await retry(page).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(product.name)
})

test('al abrir el carrito se actualiza el precio y se saca lo que ya no está visible', async ({
  page,
}) => {
  const [kept, gone] = visible.filter(
    (p) => p.price !== null && p.minQuantity === 1,
  )

  // La clienta arma el carrito con los datos de siempre.
  for (const p of [kept, gone]) {
    await page.goto(`/producto/${p.slug}`)
    await page
      .getByRole('button', { name: 'Agregar al carrito', exact: true })
      .click()
  }

  // Después, la dueña cambia el precio de uno y oculta el otro.
  await page.route(`**/api/products/${kept.slug}`, async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      json: { ...(await response.json()), price: 12345 },
    })
  })
  await page.route(`**/api/products/${gone.slug}`, (route) =>
    route.fulfill({
      status: 404,
      json: { error: { code: 'not_found', message: 'No existe' } },
    }),
  )

  await page.locator('[data-cart-button]').click()
  await expect(drawer(page)).toBeVisible()
  await expect(drawer(page)).toContainText(`Sacamos ${gone.name} de tu pedido`)
  await expect(drawer(page).getByText(kept.name).first()).toBeVisible()
  await expect(drawer(page).getByText(gone.name, { exact: true })).toHaveCount(
    0,
  )
  await expect(drawer(page)).toContainText(/12\.345/)
  await expect(page.locator('[data-cart-button]')).toHaveAccessibleName(
    'Ver carrito, 1 producto',
  )
})
