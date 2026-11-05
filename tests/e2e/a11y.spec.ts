import catalog from '../../src/data/catalog.json' with { type: 'json' }
import { expect, expectAccessible, test, type Page } from './fixtures.ts'

// axe (WCAG 2.2 A y AA) en cada pantalla y en los estados que Lighthouse no ve: carrito abierto, buscador del
// celular, sin resultados, 404 y la API caída. Corre en los tres anchos.
const visible = catalog.products.filter((p) => p.isVisible)
const product = visible.find((p) => p.price !== null)!
const category = catalog.categories.find(
  (c) => c.isVisible && visible.some((p) => p.categoryIds.includes(c.id)),
)!

// Con los datos de la API ya dibujados (si no, axe revisaría los esqueletos).
const ready = (page: Page) => page.getByRole('heading', { level: 1 }).waitFor()

test('inicio, categoría y producto', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('article').first().waitFor()
  await expectAccessible(page)

  await page.goto(`/categoria/${category.slug}`)
  await page.getByRole('article').first().waitFor()
  await expectAccessible(page)

  await page.goto(`/producto/${product.slug}`)
  await ready(page)
  await expectAccessible(page)
})

test('carrito abierto con un producto', async ({ page }) => {
  await page.goto(`/producto/${product.slug}`)
  await page
    .getByRole('button', { name: 'Agregar al carrito', exact: true })
    .click()
  await page.locator('[data-cart-button]').click()
  await expect(page.getByRole('dialog', { name: 'Tu pedido' })).toBeVisible()
  await expectAccessible(page)
})

test('buscador del celular abierto y búsqueda sin resultados', async ({
  page,
}) => {
  await page.goto('/?q=zzzzzz')
  await expect(page.getByText(/No encontramos/)).toBeVisible()
  const toggle = page.getByRole('button', { name: 'Buscar' })
  if (await toggle.isVisible()) await toggle.click()
  await expect(
    page.getByRole('searchbox', { name: 'Buscar productos' }),
  ).toBeVisible()
  await expectAccessible(page)
})

test('página no encontrada', async ({ page }) => {
  await page.goto('/no-existe')
  await ready(page)
  await expectAccessible(page)
})

test('la API caída: pantalla de error', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort('connectionrefused'))
  await page.goto('/')
  await expect(page.getByRole('alert')).toBeVisible()
  await expectAccessible(page)
})
