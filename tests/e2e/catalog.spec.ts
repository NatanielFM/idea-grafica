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
// La home muestra 4 destacados y el catálogo sin filtro no los repite.
const featuredShown = visibleProducts
  .filter((p) => p.isFeatured)
  .sort((a, b) => a.sortOrder - b.sortOrder)
  .slice(0, 4)
const unfilteredCount = visibleProducts.length - featuredShown.length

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
  ).toHaveCount(featuredShown.length)
  await expect(
    page.getByRole('heading', { level: 2, name: 'Cómo pedir' }),
  ).toBeVisible()
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Armá tu pedido' }),
  ).toBeVisible()
  await expect(catalogCards(page)).toHaveCount(unfilteredCount)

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
  await expect(page).toHaveURL(`/?cat=${category.slug}`)
  await expect(catalogCards(page)).toHaveCount(inCategory.length)
  await expect(
    chipsGroup(page).getByRole('button', { name: category.name }),
  ).toHaveAttribute('aria-pressed', 'true')

  await chipsGroup(page).getByRole('button', { name: 'Todos' }).click()
  await expect(catalogCards(page)).toHaveCount(unfilteredCount)
})

test('los chips quedan visibles mientras se recorre el catálogo', async ({
  page,
}) => {
  await page.goto('/')
  await page
    .locator('#catalogo')
    .getByRole('article')
    .last()
    .scrollIntoViewIfNeeded()
  await expect(chipsGroup(page)).toBeInViewport()
  await chipsGroup(page).getByRole('button', { name: category.name }).click()
  await expect(catalogCards(page)).toHaveCount(inCategory.length)
})

test('el catálogo sin filtro no repite los destacados, con filtro sí', async ({
  page,
}) => {
  const featured = featuredShown[0]
  await page.goto('/')
  await expect(
    catalogCards(page).locator(`a[href="/producto/${featured.slug}"]`),
  ).toHaveCount(0)
  await page.goto(`/?q=${encodeURIComponent(featured.name)}`)
  await expect(
    catalogCards(page).locator(`a[href="/producto/${featured.slug}"]`),
  ).toHaveCount(1)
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
      has: page.getByRole('link', { name: target.name, exact: true }),
    }),
  ).toHaveCount(1)

  // Link compartido con categoría y búsqueda.
  const inCat = inCategory[0]
  await page.goto(`/?cat=${category.slug}&q=${encodeURIComponent(inCat.name)}`)
  await expect(
    catalogCards(page).first().locator('[data-card-link]'),
  ).toHaveText(inCat.name)
  // El aviso del carrito también es un status (vacío), por eso se filtra por el texto del resultado.
  await expect(
    page.getByRole('status').filter({ hasText: 'resultados para' }),
  ).toContainText(inCat.name)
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
  await expect(catalogCards(page)).toHaveCount(unfilteredCount)
})

test('sin resultados: estado vacío con WhatsApp y salida', async ({ page }) => {
  await page.goto('/?q=zzzzzz')
  await expect(page.getByText('No encontramos eso')).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Consultar por WhatsApp', exact: true }),
  ).toHaveAttribute(
    'href',
    new RegExp(`^https://wa\\.me/${settings.whatsappNumber}\\?text=.*zzzzzz`),
  )
  await page.getByRole('link', { name: 'Ver todos los productos' }).click()
  await expect(catalogCards(page)).toHaveCount(unfilteredCount)
})

test('tarjeta: precio en sus tres formas, badge y botones', async ({
  page,
}) => {
  await page.goto('/')
  const card = (slug: string) =>
    page
      .getByRole('article')
      .filter({ has: page.locator(`a[href="/producto/${slug}"]`) })
      .first()
  const fixed = visibleProducts.find((p) => p.price !== null && !p.priceFrom)!
  const from = visibleProducts.find((p) => p.priceFrom)!
  const ask = visibleProducts.find((p) => p.price === null)!
  await expect(card(fixed.slug)).toContainText(/\$\s?[\d.]+/)
  await expect(card(fixed.slug)).not.toContainText('Desde')
  await expect(card(from.slug)).toContainText('Desde')
  await expect(card(ask.slug)).toContainText('Precio a consultar')
  await expect(card(ask.slug).getByRole('img')).toHaveAttribute('alt', /.+/)
  await expect(
    card(ask.slug).getByRole('button', { name: 'Agregar' }),
  ).toBeVisible()
  await expect(
    card(ask.slug).getByRole('link', { name: /Consultar por WhatsApp/ }),
  ).toBeVisible()
  await expect(card(featuredShown[0].slug)).toContainText('Destacado')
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

test('tarjeta: con el teclado el aro de foco rodea toda la tarjeta', async ({
  page,
}) => {
  await page.goto('/')
  const card = catalogCards(page).first()
  await card.locator('[data-card-link]').focus()
  await expect(card).toHaveCSS('outline-style', 'solid')
  await expect(card).toHaveCSS('outline-width', '3px')
  // El link no dibuja un segundo aro sobre el nombre.
  await expect(card.locator('[data-card-link]')).toHaveCSS(
    'outline-style',
    'none',
  )
})
