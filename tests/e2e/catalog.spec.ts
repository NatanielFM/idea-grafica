import { expect, test, type Page } from '@playwright/test'
import catalog from '../../src/data/catalog.json' with { type: 'json' }

// Los datos salen del mismo JSON que usa la app: si la dueña cambia nombres, los tests siguen andando.
const { settings, categories, products } = catalog
const visibleProducts = products.filter((p) => p.isVisible)
const category = categories.find(
  (c) =>
    c.isVisible &&
    visibleProducts.some((p) => p.categoryIds.includes(c.id)) &&
    visibleProducts.some((p) => !p.categoryIds.includes(c.id)),
)!
const inCategory = visibleProducts.filter((p) =>
  p.categoryIds.includes(category.id),
)
const outOfCategory = visibleProducts.find(
  (p) => !p.categoryIds.includes(category.id),
)!
const hiddenCategory = categories.find((c) => !c.isVisible)!

const catalogCards = (page: Page) =>
  page.locator('#catalogo').getByRole('article')
const chipsGroup = (page: Page) =>
  page.getByRole('group', { name: 'Categorías' })

test('la home arma hero, chips, destacados y cómo pedir desde los datos', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    settings.heroTitle,
  )
  await expect(page.getByText(settings.heroSubtitle)).toBeVisible()
  await expect(
    page.getByText('Ideas + Diseño + Impresión = Grandes proyectos'),
  ).toBeVisible()

  const visibleCategories = categories
    .filter(
      (c) =>
        c.isVisible &&
        visibleProducts.some((p) => p.categoryIds.includes(c.id)),
    )
    .sort((a, b) => a.sortOrder - b.sortOrder)
  await expect(chipsGroup(page).getByRole('button')).toHaveText([
    'Todos',
    ...visibleCategories.map((c) => c.name),
  ])
  await expect(
    page.getByRole('button', { name: hiddenCategory.name }),
  ).toHaveCount(0)

  await expect(
    page.getByRole('region', { name: 'Destacados' }).getByRole('article'),
  ).toHaveCount(visibleProducts.filter((p) => p.isFeatured).length)
  await expect(
    page.getByRole('heading', { level: 2, name: 'Cómo pedir' }),
  ).toBeVisible()
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Armá tu pedido' }),
  ).toBeVisible()
  await expect(catalogCards(page)).toHaveCount(visibleProducts.length)

  // "Ver catálogo" baja hasta el catálogo.
  await page.getByRole('link', { name: 'Ver catálogo' }).click()
  await expect(page).toHaveURL(/#catalogo$/)
  await expect(
    page.getByRole('heading', { level: 2, name: 'Catálogo' }),
  ).toBeInViewport()
})

test('un chip filtra el catálogo y queda en la URL', async ({ page }) => {
  await page.goto('/')
  await chipsGroup(page).getByRole('button', { name: category.name }).click()
  await expect(page).toHaveURL(new RegExp(`\\?cat=${category.slug}#catalogo$`))
  await expect(catalogCards(page)).toHaveCount(inCategory.length)
  await expect(
    chipsGroup(page).getByRole('button', { name: category.name }),
  ).toHaveAttribute('aria-pressed', 'true')
  // Al elegir un chip la página baja al catálogo.
  await expect(
    page.getByRole('heading', { level: 2, name: 'Catálogo' }),
  ).toBeInViewport()

  await chipsGroup(page).getByRole('button', { name: 'Todos' }).click()
  await expect(catalogCards(page)).toHaveCount(visibleProducts.length)
})

test('el buscador filtra, y ?cat= y ?q= abren la home ya filtrada', async ({
  page,
  viewport,
}) => {
  const target = visibleProducts.find((p) => p.price !== null)!
  const word = target.name.split(' ')[0]

  // Desde el buscador del header (en celular, primero la lupa).
  await page.goto('/')
  const search = page.getByRole('searchbox', { name: 'Buscar productos' })
  if (viewport!.width < 768)
    await page.getByRole('button', { name: 'Buscar' }).click()
  await search.fill(word)
  await search.press('Enter')
  await expect(page).toHaveURL(`/?q=${encodeURIComponent(word)}#catalogo`)
  await expect(
    catalogCards(page).filter({
      has: page.getByRole('link', { name: target.name }),
    }),
  ).toHaveCount(1)

  // Link compartido con categoría y búsqueda.
  const inCat = inCategory[0]
  await page.goto(`/?cat=${category.slug}&q=${encodeURIComponent(inCat.name)}`)
  await expect(catalogCards(page).first().getByRole('link')).toHaveText(
    inCat.name,
  )
  await expect(page.getByRole('status')).toContainText(inCat.name)
  await expect(
    chipsGroup(page).getByRole('button', { name: category.name }),
  ).toHaveAttribute('aria-pressed', 'true')

  // Un producto de otra categoría no aparece con este filtro.
  await page.goto(
    `/?cat=${category.slug}&q=${encodeURIComponent(outOfCategory.name)}`,
  )
  await expect(catalogCards(page)).toHaveCount(0)

  // Categoría oculta en ?cat=: se ignora y se ve todo.
  await page.goto(`/?cat=${hiddenCategory.slug}`)
  await expect(catalogCards(page)).toHaveCount(visibleProducts.length)
})

test('sin resultados: estado vacío con WhatsApp y salida', async ({ page }) => {
  await page.goto('/?q=zzzzzz')
  await expect(page.getByText('No encontramos eso')).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Consultar por WhatsApp' }),
  ).toHaveAttribute(
    'href',
    new RegExp(`^https://wa\\.me/${settings.whatsappNumber}\\?text=.*zzzzzz`),
  )
  await page.getByRole('link', { name: 'Ver todos los productos' }).click()
  await expect(catalogCards(page)).toHaveCount(visibleProducts.length)
})

test('tarjeta: precio en sus tres formas, badge y botones', async ({
  page,
}) => {
  await page.goto('/')
  const card = (slug: string) =>
    catalogCards(page).filter({
      has: page.locator(`a[href="/producto/${slug}"]`),
    })
  const fixed = visibleProducts.find((p) => p.price !== null && !p.priceFrom)!
  const from = visibleProducts.find((p) => p.priceFrom)!
  const ask = visibleProducts.find((p) => p.price === null)!
  const featured = visibleProducts.find((p) => p.isFeatured)!

  await expect(card(fixed.slug)).toContainText(/\$\s?[\d.]+/)
  await expect(card(fixed.slug)).not.toContainText('Desde')
  await expect(card(from.slug)).toContainText('Desde')
  await expect(card(ask.slug)).toContainText('Precio a consultar')
  await expect(card(ask.slug).getByRole('img')).toHaveAttribute('alt', /.+/)
  await expect(
    card(ask.slug).getByRole('button', { name: 'Agregar' }),
  ).toBeVisible()
  await expect(
    card(ask.slug).getByRole('button', { name: /Consultar por WhatsApp/ }),
  ).toBeVisible()
  await expect(card(featured.slug)).toContainText('Destacado')
})

test('/categoria/:slug muestra su grilla y da 404 si está oculta', async ({
  page,
}) => {
  await page.goto(`/categoria/${category.slug}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    category.name,
  )
  await expect(page.getByRole('article')).toHaveCount(inCategory.length)

  await page.goto(`/categoria/${hiddenCategory.slug}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Esta página no existe',
  )
})
