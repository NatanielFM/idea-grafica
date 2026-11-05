import { expect, test, type Browser, type Page } from '@playwright/test'
import { sameOrigin } from './same-origin.ts'

// Recorrido completo de la dueña: crea la categoría "Día de la Madre", un producto con 2 fotos en ella, lo edita,
// lo duplica, oculta la categoría y borra todo; en cada paso mira la tienda pública. Corre en el proyecto "admin".
// Cada visita a la tienda usa un contexto nuevo (sin el caché de 60 s del navegador) para ver lo que vería un cliente.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const CATEGORY = 'Día de la Madre'
const CATEGORY_SLUG = 'dia-de-la-madre'
const PRODUCT = 'Taza Mamá Genial'
const NOT_FOUND = 'Esta página no existe'

test.beforeAll(async ({ request }) => {
  // Restos de una corrida cortada.
  const products = (
    await (
      await request.get('/api/admin/products?q=Mam%C3%A1%20Genial&limit=100')
    ).json()
  ).items as { id: string }[]
  for (const p of products)
    await request.delete(`/api/admin/products/${p.id}`, sameOrigin)
  for (const c of (await (
    await request.get('/api/admin/categories')
  ).json()) as {
    id: string
    name: string
  }[])
    if (c.name === CATEGORY)
      await request.delete(`/api/admin/categories/${c.id}`, sameOrigin)
})

async function shop<T>(browser: Browser, check: (page: Page) => Promise<T>) {
  const context = await browser.newContext()
  try {
    return await check(await context.newPage())
  } finally {
    await context.close()
  }
}

const notice = (page: Page) => page.getByTestId('admin-notice')
const isNotFound = async (page: Page, path: string) => {
  await page.goto(path)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(NOT_FOUND)
}
const snap = (page: Page, name: string) =>
  page.screenshot({
    path: `test-results/admin-screens/flujo-${name}.png`,
    fullPage: true,
  })

test('Día de la Madre: crear, publicar, editar, duplicar, ocultar y borrar, mirando la tienda en cada paso', async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000)

  // 1. Crear la categoría. Sin productos visibles todavía no existe en la tienda.
  await page.goto('/admin/categorias')
  await page.getByRole('button', { name: 'Nueva categoría' }).click()
  const panel = page.getByRole('dialog', { name: 'Nueva categoría' })
  await panel.getByLabel('Nombre').fill(CATEGORY)
  await panel.getByLabel('Descripción').fill('Regalos para mamá')
  await expect(panel.getByTestId('category-url')).toContainText(
    `/categoria/${CATEGORY_SLUG}`,
  )
  await panel.getByRole('button', { name: 'Guardar' }).click()
  await expect(notice(page)).toContainText(`Creaste la categoría ${CATEGORY}`)
  await shop(browser, (s) => isNotFound(s, `/categoria/${CATEGORY_SLUG}`))

  // 2. Crear el producto con 2 fotos en esa categoría.
  await page.goto('/admin/productos/nuevo')
  await page.getByLabel('Nombre', { exact: true }).fill(PRODUCT)
  await page
    .getByLabel('Descripción corta')
    .fill('Taza con frase personalizada')
  await page.getByLabel('Precio en pesos').fill('9000')
  await page
    .getByRole('group', { name: 'Categorías del producto' })
    .getByRole('button', { name: CATEGORY })
    .click()
  await page.getByLabel('Elegir fotos del producto').setInputFiles([
    { name: 'frente.png', mimeType: 'image/png', buffer: PNG },
    { name: 'lado.png', mimeType: 'image/png', buffer: PNG },
  ])
  const alts = page.getByLabel('Texto alternativo')
  await expect(alts).toHaveCount(2)
  await alts.nth(0).fill('Taza de frente con la frase')
  await alts.nth(1).fill('Taza de costado')
  await snap(page, 'producto-formulario')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(notice(page)).toContainText(`Creaste el producto ${PRODUCT}`)
  await snap(page, 'productos-lista')

  await shop(browser, async (s) => {
    await s.goto('/producto/taza-mama-genial')
    await expect(s.getByRole('heading', { level: 1 })).toHaveText(PRODUCT)
    await expect(s.getByText('9.000').first()).toBeVisible()
    await expect(
      s.getByRole('img', { name: 'Taza de frente con la frase' }).first(),
    ).toBeVisible()
    // Dos fotos = dos miniaturas en la galería.
    await expect(
      s.getByRole('img', { name: 'Taza de costado' }).first(),
    ).toBeAttached()
    await s.goto(`/categoria/${CATEGORY_SLUG}`)
    await expect(s.getByRole('heading', { level: 1 })).toHaveText(CATEGORY)
    await expect(s.getByRole('article')).toHaveCount(1)
    await s.goto('/')
    await expect(
      s
        .getByRole('group', { name: 'Categorías' })
        .getByRole('button', { name: CATEGORY }),
    ).toBeVisible()
  })

  // 3. Editar: nuevo nombre y precio "Desde".
  await page.goto('/admin/productos')
  await page.getByLabel('Buscar productos').fill('Mamá Genial')
  await expect(page.getByText(/con esos filtros/)).toBeVisible() // el filtro ya se aplicó
  await page.getByRole('link', { name: PRODUCT, exact: true }).click()
  await page.getByLabel('Nombre', { exact: true }).fill('Taza Mamá Genial XL')
  await page.getByText('Desde', { exact: true }).click()
  await page.getByLabel('Precio en pesos').fill('11000')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(notice(page)).toContainText(
    'Guardaste los cambios de Taza Mamá Genial XL',
  )
  await shop(browser, async (s) => {
    // El link no cambió al renombrar.
    await s.goto('/producto/taza-mama-genial')
    await expect(s.getByRole('heading', { level: 1 })).toHaveText(
      'Taza Mamá Genial XL',
    )
    await expect(s.getByText(/Desde/).first()).toBeVisible()
    await expect(s.getByText('11.000').first()).toBeVisible()
  })

  // 4. Duplicar: la copia nace oculta; la tienda no la muestra.
  await page.goto('/admin/productos')
  await page.getByLabel('Buscar productos').fill('Mamá Genial')
  await expect(page.getByText(/con esos filtros/)).toBeVisible() // el filtro ya se aplicó
  await page
    .getByRole('button', { name: 'Duplicar Taza Mamá Genial XL' })
    .click()
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue(
    'Taza Mamá Genial XL (copia)',
  )
  const copyUrl = page.url()
  await page.getByRole('link', { name: 'Cancelar' }).click()
  const copyRow = page.getByRole('row').filter({ hasText: '(copia)' })
  await expect(
    copyRow.getByRole('switch', { name: /Visible/ }),
  ).toHaveAttribute('aria-checked', 'false')
  await shop(browser, async (s) => {
    await s.goto(`/categoria/${CATEGORY_SLUG}`)
    await expect(s.getByRole('article')).toHaveCount(1)
    await isNotFound(s, '/producto/taza-mama-genial-xl-copia')
  })
  expect(copyUrl).toContain('/admin/productos/')

  // 5. Ocultar la categoría: desaparece de la tienda, el producto sigue.
  await page.goto('/admin/categorias')
  await page
    .getByRole('switch', { name: `Visible en la tienda: ${CATEGORY}` })
    .click()
  await expect(notice(page)).toContainText(`${CATEGORY} quedó oculta`)
  await shop(browser, async (s) => {
    await isNotFound(s, `/categoria/${CATEGORY_SLUG}`)
    await s.goto('/')
    await expect(
      s
        .getByRole('group', { name: 'Categorías' })
        .getByRole('button', { name: 'Todos' }),
    ).toBeVisible()
    await expect(
      s
        .getByRole('group', { name: 'Categorías' })
        .getByRole('button', { name: CATEGORY }),
    ).toHaveCount(0)
    await s.goto('/producto/taza-mama-genial')
    await expect(s.getByRole('heading', { level: 1 })).toHaveText(
      'Taza Mamá Genial XL',
    )
  })

  // 6. Borrar todo: la copia, el producto y la categoría.
  await page.goto('/admin/productos')
  await page.getByLabel('Buscar productos').fill('Mamá Genial')
  await expect(page.getByText(/con esos filtros/)).toBeVisible() // el filtro ya se aplicó
  for (const name of ['Taza Mamá Genial XL (copia)', 'Taza Mamá Genial XL']) {
    await page.getByRole('button', { name: `Eliminar ${name}` }).click()
    await page.getByRole('button', { name: 'Sí, eliminar' }).click()
    await expect(notice(page)).toContainText(`Eliminaste el producto ${name}`)
  }
  await page.goto('/admin/categorias')
  await page.getByRole('button', { name: `Eliminar ${CATEGORY}` }).click()
  await expect(page.getByRole('dialog')).toContainText('no tiene productos')
  await page.getByRole('button', { name: 'Sí, eliminar' }).click()
  await expect(notice(page)).toContainText(
    `Eliminaste la categoría ${CATEGORY}`,
  )

  await shop(browser, async (s) => {
    await isNotFound(s, '/producto/taza-mama-genial')
    await isNotFound(s, `/categoria/${CATEGORY_SLUG}`)
  })
})
