import { expect, test } from '@playwright/test'
import catalog from '../../src/data/catalog.json' with { type: 'json' }

// Los datos salen del mismo JSON que usa la app: si la dueña cambia nombres, el test sigue andando.
const { settings, categories, products } = catalog
const category = categories.find(
  (c) =>
    c.isVisible &&
    products.some((p) => p.isVisible && p.categoryIds.includes(c.id)),
)!
const product = products.find(
  (p) => p.isVisible && p.categoryIds.includes(category.id),
)!

test('recorre inicio, categoría, producto y 404', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(
    `${settings.businessName} · ${settings.tagline}`,
  )
  await expect(
    page.getByRole('link', { name: settings.businessName }),
  ).toBeVisible()
  await expect(
    page.getByRole('complementary', { name: 'Avisos' }),
  ).toContainText(settings.marqueeMessages[0])
  await expect(
    page.getByRole('button', { name: 'Ver carrito, 0 productos' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Escribinos por WhatsApp', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('contentinfo')).toContainText(settings.tagline)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    settings.heroSubtitle,
  )

  await page.goto(`/categoria/${category.slug}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    category.name,
  )
  await expect(page).toHaveTitle(`${category.name} · ${settings.businessName}`)

  // Bajamos hasta el fondo y al entrar al producto la página tiene que arrancar arriba.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.getByRole('link', { name: product.name, exact: true }).click()
  await expect(page).toHaveURL(`/producto/${product.slug}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(product.name)
  await expect(page).toHaveTitle(`${product.name} · ${settings.businessName}`)
  // Al navegar, React reemplaza la descripción: nunca quedan dos.
  await expect(page.locator('meta[name="description"]')).toHaveCount(1)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)

  for (const missing of [
    '/no-existe',
    '/producto/no-existe',
    '/categoria/no-existe',
  ]) {
    await page.goto(missing)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Esta página no existe',
    )
    await expect(page).toHaveTitle(
      `Página no encontrada · ${settings.businessName}`,
    )
  }
  await page.getByRole('link', { name: 'Volver al inicio' }).click()
  await expect(page).toHaveURL('/')
})

test('buscador: en el celular se abre con la lupa', async ({
  page,
  viewport,
}) => {
  await page.goto('/')
  const search = page.getByRole('searchbox', { name: 'Buscar productos' })

  if (viewport!.width >= 768) {
    await expect(search).toBeVisible()
    await expect(page.getByRole('button', { name: 'Buscar' })).toBeHidden()
    return
  }

  await expect(search).toBeHidden()
  await page.getByRole('button', { name: 'Buscar' }).click()
  await expect(search).toBeFocused()
  await search.fill('agenda')
  await expect(
    page.getByRole('button', { name: 'Limpiar búsqueda' }),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(search).toBeHidden()
  await expect(page.getByRole('button', { name: 'Buscar' })).toBeFocused()
})
