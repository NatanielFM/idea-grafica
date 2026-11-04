import { expect, test } from '@playwright/test'
import catalog from '../../src/data/catalog.json' with { type: 'json' }

const { categories, products } = catalog
const visible = products.filter((p) => p.isVisible)
const withMinimum = visible.find((p) => p.minQuantity > 1)!
const withoutMinimum = visible.find((p) => p.minQuantity === 1)!
const withGallery = visible.find((p) => p.images.length > 1)!
const single = visible.find((p) => p.images.length === 1)!
const hidden = products.find((p) => !p.isVisible)!

test('migas de pan, nombre, precio, descripción y categorías', async ({
  page,
}) => {
  const p = withGallery
  const category = categories.find((c) => c.id === p.categoryIds[0])!
  await page.goto(`/producto/${p.slug}`)

  const crumbs = page.getByRole('navigation', { name: 'Migas de pan' })
  await expect(crumbs.getByRole('link', { name: 'Inicio' })).toHaveAttribute(
    'href',
    '/',
  )
  await expect(
    crumbs.getByRole('link', { name: category.name }),
  ).toHaveAttribute('href', `/categoria/${category.slug}`)
  await expect(crumbs.locator('[aria-current="page"]')).toContainText(p.name)

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.name)
  await expect(page.getByText(/\$\s?[\d.]+/).first()).toBeVisible()
  await expect(page.getByText(p.description.split('\n')[0])).toBeVisible()

  // Los chips de categoría llevan a cada categoría.
  await page
    .getByRole('list', { name: 'Categorías' })
    .getByRole('link', { name: category.name })
    .click()
  await expect(page).toHaveURL(`/categoria/${category.slug}`)
})

test('la descripción respeta los saltos de línea', async ({ page }) => {
  const multiline = visible.find((p) => p.description.includes('\n'))
  test.skip(!multiline, 'ningún producto de ejemplo tiene saltos de línea')
  await page.goto(`/producto/${multiline!.slug}`)
  const whiteSpace = await page
    .getByText(multiline!.description.split('\n')[0])
    .evaluate((el) => getComputedStyle(el).whiteSpace)
  expect(whiteSpace).toBe('pre-line')
})

test('cantidad mínima: aviso y stepper que no baja del mínimo', async ({
  page,
}) => {
  const min = withMinimum.minQuantity
  await page.goto(`/producto/${withMinimum.slug}`)
  await expect(page.getByText(`Cantidad mínima: ${min} unidades`)).toBeVisible()

  const quantity = page.locator('output')
  const less = page.getByRole('button', { name: 'Quitar una unidad' })
  const more = page.getByRole('button', { name: 'Agregar una unidad' })
  await expect(quantity).toHaveText(String(min))
  await expect(less).toBeDisabled()

  await more.click()
  await expect(quantity).toHaveText(String(min + 1))
  await expect(less).toBeEnabled()
  await less.click()
  await expect(quantity).toHaveText(String(min))
  await expect(less).toBeDisabled()

  // Al pasar a otro producto la cantidad arranca en el mínimo de ese producto.
  await more.click()
  const other = visible.find(
    (p) =>
      p.id !== withMinimum.id &&
      p.minQuantity !== min + 1 &&
      p.categoryIds.some((c) => withMinimum.categoryIds.includes(c)),
  )
  test.skip(!other, 'no hay un relacionado con otro mínimo')
  await page
    .getByRole('region', { name: 'Productos relacionados' })
    .getByRole('link', { name: other!.name, exact: true })
    .click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(other!.name)
  await expect(quantity).toHaveText(String(other!.minQuantity))
})

test('sin mínimo no hay aviso y el stepper arranca en 1', async ({ page }) => {
  await page.goto(`/producto/${withoutMinimum.slug}`)
  await expect(page.getByText('Cantidad mínima')).toHaveCount(0)
  await expect(page.locator('output')).toHaveText('1')
  await expect(
    page.getByRole('button', { name: 'Quitar una unidad' }),
  ).toBeDisabled()
})

test('botones de compra visibles', async ({ page }) => {
  await page.goto(`/producto/${withoutMinimum.slug}`)
  await expect(
    page.getByRole('button', { name: 'Agregar al carrito' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', {
      name: `Consultar por WhatsApp sobre ${withoutMinimum.name} (se abre en una pestaña nueva)`,
    }),
  ).toBeVisible()
})

test('un producto oculto o inexistente da 404', async ({ page }) => {
  for (const slug of [hidden.slug, 'no-existe']) {
    await page.goto(`/producto/${slug}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Esta página no existe',
    )
  }
})

test('galería: miniaturas y teclado', async ({ page }) => {
  const p = withGallery
  await page.goto(`/producto/${p.slug}`)
  const gallery = page.getByRole('group', { name: 'Fotos del producto' })
  const thumbs = page.getByRole('button', { name: /^Ver foto/ })
  await expect(thumbs).toHaveCount(p.images.length)
  await expect(thumbs.first()).toHaveAttribute('aria-current', 'true')

  // Flecha derecha con el foco en la galería: pasa a la foto siguiente.
  await gallery.focus()
  await page.keyboard.press('ArrowRight')
  await expect(thumbs.nth(1)).toHaveAttribute('aria-current', 'true')
  await page.keyboard.press('ArrowLeft')
  await expect(thumbs.first()).toHaveAttribute('aria-current', 'true')

  // Las miniaturas se alcanzan con Tab y se activan con Enter.
  await thumbs.nth(1).focus()
  await page.keyboard.press('Enter')
  await expect(thumbs.nth(1)).toHaveAttribute('aria-current', 'true')

  // Cada foto tiene texto alternativo.
  for (const image of p.images)
    await expect(page.getByRole('img', { name: image.alt })).toHaveCount(1)
})

test('con una sola foto no hay miniaturas', async ({ page }) => {
  await page.goto(`/producto/${single.slug}`)
  await expect(
    page.getByRole('img', { name: single.images[0].alt }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: /^Ver foto/ })).toHaveCount(0)
  await expect(
    page.getByRole('group', { name: 'Fotos del producto' }),
  ).toHaveCount(0)
})

test('relacionados: hasta 4, de las mismas categorías, sin el propio', async ({
  page,
}) => {
  const p = visible.find(
    (x) =>
      visible.filter(
        (o) =>
          o.id !== x.id && o.categoryIds.some((c) => x.categoryIds.includes(c)),
      ).length > 0,
  )!
  const expected = visible
    .filter(
      (o) =>
        o.id !== p.id && o.categoryIds.some((c) => p.categoryIds.includes(c)),
    )
    .slice(0, 4)
  await page.goto(`/producto/${p.slug}`)
  const section = page.getByRole('region', { name: 'Productos relacionados' })
  await expect(section.getByRole('article')).toHaveCount(expected.length)
  await expect(
    section.getByRole('link', { name: p.name, exact: true }),
  ).toHaveCount(0)
})

test('barra fija de compra: solo en pantallas angostas y cuando el botón no se ve', async ({
  page,
  viewport,
}) => {
  await page.goto(`/producto/${withoutMinimum.slug}`)
  const bar = page.getByRole('region', { name: 'Comprar' })
  const inline = page.getByRole('button', {
    name: 'Agregar al carrito',
    exact: true,
  })

  if (viewport!.width >= 1024) {
    await expect(inline).toBeInViewport()
    await expect(bar).toHaveCount(0)
    return
  }

  // Arriba, el botón de la página no se ve: aparece la barra con precio y Agregar.
  await expect(inline).not.toBeInViewport()
  await expect(bar).toBeVisible()
  await expect(bar.getByRole('button', { name: /^Agregar/ })).toBeVisible()
  await expect(bar).toContainText(/\$\s?[\d.]+|Precio a consultar/)

  // Al llegar al botón de la página, la barra se va.
  await inline.scrollIntoViewIfNeeded()
  await expect(bar).toHaveCount(0)
})
