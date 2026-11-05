import { expect, test, type Page } from '@playwright/test'
import catalog from '../../src/data/catalog.json' with { type: 'json' }

// Lo que ven WhatsApp, Facebook y Google: el HTML que entrega el Worker, sin ejecutar JavaScript.
// También corre contra producción (BASE_URL), donde los datos son los de catalog.json.
test.use({ javaScriptEnabled: false })
test.beforeEach(() =>
  test.skip(test.info().project.name !== 'escritorio', 'No depende del ancho'),
)

const { settings } = catalog
const visible = catalog.products.filter((p) => p.isVisible)
const withPrice = visible.find((p) => p.price !== null && !p.priceFrom)!
const noPrice = visible.find((p) => p.price === null)!
const category = catalog.categories.find(
  (c) => c.isVisible && visible.some((p) => p.categoryIds.includes(c.id)),
)!

const meta = (page: Page, key: string) =>
  page
    .locator(`meta[property="${key}"], meta[name="${key}"]`)
    .first()
    .getAttribute('content')
const jsonLd = async (page: Page) =>
  JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ??
      '{}',
  ) as Record<string, unknown>

async function expectShareTags(page: Page, path: string, title: string) {
  await expect(page).toHaveTitle(title)
  const url = await meta(page, 'og:url')
  expect(url).toMatch(new RegExp(`^https://[^/]+${path}$`))
  expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(
    url,
  )
  for (const key of [
    'description',
    'og:title',
    'og:description',
    'og:type',
    'twitter:card',
    'twitter:image',
  ])
    expect(await meta(page, key), key).toBeTruthy()
  // og:image absoluta, en el mismo sitio que og:url (SITE_URL), y que se pueda bajar: es lo primero que pide
  // WhatsApp. Se baja la ruta del sitio que se está probando (en local, SITE_URL sigue siendo producción).
  const image = new URL((await meta(page, 'og:image'))!)
  expect(image.origin).toBe(new URL(url!).origin)
  const res = await page.request.get(image.pathname)
  expect(res.ok(), image.pathname).toBe(true)
  expect(res.headers()['content-type']).toMatch(/^image\//)
}

test('inicio: etiquetas para compartir y Organization con el Instagram', async ({
  page,
}) => {
  await page.goto('/')
  await expectShareTags(
    page,
    '/',
    `${settings.businessName} · ${settings.tagline}`,
  )
  expect(await meta(page, 'og:type')).toBe('website')
  expect(await jsonLd(page)).toMatchObject({
    '@type': 'Organization',
    name: settings.businessName,
    sameAs: [settings.instagramUrl],
  })
})

test('producto con precio: og:type product y Offer en ARS', async ({
  page,
}) => {
  await page.goto(`/producto/${withPrice.slug}`)
  await expectShareTags(
    page,
    `/producto/${withPrice.slug}`,
    `${withPrice.name} · ${settings.businessName}`,
  )
  expect(await meta(page, 'og:type')).toBe('product')
  expect(await meta(page, 'og:title')).toBe(withPrice.name)
  expect(await jsonLd(page)).toMatchObject({
    '@type': 'Product',
    name: withPrice.name,
    offers: { price: withPrice.price, priceCurrency: 'ARS' },
  })
})

test('producto sin precio: Product sin offers', async ({ page }) => {
  await page.goto(`/producto/${noPrice.slug}`)
  await expectShareTags(
    page,
    `/producto/${noPrice.slug}`,
    `${noPrice.name} · ${settings.businessName}`,
  )
  const product = await jsonLd(page)
  expect(product['@type']).toBe('Product')
  expect(product).not.toHaveProperty('offers')
})

test('categoría: su nombre en el título y en og:title', async ({ page }) => {
  await page.goto(`/categoria/${category.slug}`)
  await expectShareTags(
    page,
    `/categoria/${category.slug}`,
    `${category.name} · ${settings.businessName}`,
  )
  expect(await meta(page, 'og:title')).toBe(category.name)
})

test('producto inexistente: 404 con noindex', async ({ page }) => {
  const res = await page.goto('/producto/no-existe-este-producto')
  expect(res?.status()).toBe(404)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'noindex',
  )
})

test('sitemap.xml, robots.txt, manifest e íconos', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text()
  for (const p of visible) expect(sitemap).toContain(`/producto/${p.slug}<`)
  for (const p of catalog.products.filter((p) => !p.isVisible))
    expect(sitemap).not.toContain(`/producto/${p.slug}<`)
  expect(sitemap).toContain(`/categoria/${category.slug}<`)

  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toMatch(/Disallow: \/admin\n/)
  expect(robots).toMatch(/Disallow: \/api\n/)
  expect(robots).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/)

  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest.name).toBe(settings.businessName)
  for (const path of [
    '/favicon.svg',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/icons/apple-touch-icon.png',
  ])
    expect((await request.get(path)).ok(), path).toBe(true)
})
