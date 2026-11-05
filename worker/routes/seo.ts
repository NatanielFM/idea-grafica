import { and, asc, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { Hono, type Context } from 'hono'
import type { Product, Settings } from '../../src/shared/catalog-schema'
import { categories, products } from '../db/schema'
import { publicCache } from '../middleware/cache'
import { visibleCategories } from './categories'
import { findVisibleProduct } from './products'
import { readSettings } from './settings'

// Vistas previas al compartir y buscadores: WhatsApp, Facebook y Google leen el HTML sin ejecutar JavaScript.
// Para /, /producto/:slug y /categoria/:slug el Worker toma el index.html de la SPA y le agrega, con HTMLRewriter,
// el título, la descripción, el canonical, Open Graph, Twitter y JSON-LD con los datos de D1. Es como un filtro
// de Spring que modifica la respuesta antes de mandarla. Las URLs absolutas salen de SITE_URL (wrangler.jsonc).

type Page = {
  title: string
  /** og:title: sin el nombre del negocio, que ya va en og:site_name. */
  shareTitle: string
  description: string
  path: string
  type: 'website' | 'product'
  image?: { url: string; alt: string }
  jsonLd?: Record<string, unknown>
}

// Imagen para compartir por defecto (scripts/brand-assets.ts la genera a partir de DESIGN.md).
const DEFAULT_IMAGE = '/og-default.png'

const esc = (text: string) =>
  text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`)

// Igual que PageTitle: ~160 caracteres y los saltos de línea como espacios.
const summary = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, 160)

const siteUrl = (env: Env) => env.SITE_URL.replace(/\/+$/, '')

// Ni Facebook ni WhatsApp muestran SVG (las fotos de ejemplo lo son): sin una foto de verdad, va la de por defecto.
const shareableImages = (product: Product) =>
  product.images.filter((i) => !/\.svg$/i.test(i.url))

export function headTags(site: string, settings: Settings, page: Page) {
  const url = `${site}${page.path}`
  const image = page.image ?? {
    url: DEFAULT_IMAGE,
    alt: `${settings.businessName}: ${settings.tagline}`,
  }
  const imageUrl = `${site}${image.url}`
  const meta = (attr: 'name' | 'property', key: string, value: string) =>
    `<meta ${attr}="${key}" content="${esc(value)}">`
  return [
    meta('name', 'description', page.description),
    `<link rel="canonical" href="${esc(url)}">`,
    meta('property', 'og:site_name', settings.businessName),
    meta('property', 'og:locale', 'es_AR'),
    meta('property', 'og:type', page.type),
    meta('property', 'og:title', page.shareTitle),
    meta('property', 'og:description', page.description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', imageUrl),
    meta('property', 'og:image:alt', image.alt),
    ...(page.image
      ? []
      : [
          meta('property', 'og:image:width', '1200'),
          meta('property', 'og:image:height', '630'),
        ]),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', page.shareTitle),
    meta('name', 'twitter:description', page.description),
    meta('name', 'twitter:image', imageUrl),
    meta('name', 'twitter:image:alt', image.alt),
    // "<" escapado: un "</script>" escrito por la dueña en una descripción no cierra la etiqueta.
    ...(page.jsonLd
      ? [
          `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...page.jsonLd }).replace(/</g, '\\u003c')}</script>`,
        ]
      : []),
  ].join('\n')
}

export function productJsonLd(site: string, settings: Settings, p: Product) {
  const url = `${site}/producto/${p.slug}`
  const images = shareableImages(p).map((i) => `${site}${i.url}`)
  // Sin precio no hay offers ("Precio a consultar"); con "Desde", el precio es el mínimo.
  const offers =
    p.price === null
      ? undefined
      : p.priceFrom
        ? {
            '@type': 'AggregateOffer',
            lowPrice: p.price,
            priceCurrency: 'ARS',
            url,
          }
        : {
            '@type': 'Offer',
            price: p.price,
            priceCurrency: 'ARS',
            availability: 'https://schema.org/InStock',
            url,
          }
  return {
    '@type': 'Product',
    name: p.name,
    description: summary(p.shortDescription || p.description || p.name),
    image: images.length > 0 ? images : [`${site}${DEFAULT_IMAGE}`],
    url,
    brand: { '@type': 'Brand', name: settings.businessName },
    ...(offers && { offers }),
  }
}

// El index.html de la SPA con las etiquetas agregadas. Los datos de la página, los settings y el index.html se piden
// a la vez: cada viaje a D1 suma latencia (Lighthouse marcaba 630 ms en el producto con las consultas en fila).
// El index.html se pide como "/" sin los headers del navegador: llega entero y no un 304 de otra página.
// Si toPage no arma una página (no existe o está oculta), 404 con noindex.
async function render<T>(
  c: Context<{ Bindings: Env }>,
  data: Promise<T>,
  toPage: (data: T, settings: Settings, site: string) => Page | undefined,
) {
  const [value, settings, shell] = await Promise.all([
    data,
    readSettings(c.env.DB),
    c.env.ASSETS.fetch(new URL('/', c.req.url)),
  ])
  const site = siteUrl(c.env)
  const page = toPage(value, settings, site)
  // Cloudflare Web Analytics: sin cookies y sin datos personales; "spa" cuenta también los cambios de página
  // que hace React Router sin recargar. El panel (/admin) no lo lleva: no pasa por acá. Solo en la URL pública:
  // las visitas desde localhost (desarrollo, tests) no suman en las estadísticas.
  const token = c.env.CF_ANALYTICS_TOKEN
  const beacon =
    token && new URL(c.req.url).origin === new URL(site).origin
      ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon="${esc(JSON.stringify({ token, spa: true }))}"></script>`
      : ''
  const res = new HTMLRewriter()
    .on('title', {
      element: (el) => {
        if (page) el.setInnerContent(page.title)
      },
    })
    .on('head', {
      element: (el) => {
        el.append(
          (page
            ? headTags(site, settings, page)
            : '<meta name="robots" content="noindex">') + beacon,
          { html: true },
        )
      },
    })
    .transform(shell)
  const out = new Response(res.body, {
    status: page ? 200 : 404,
    headers: res.headers,
  })
  // El ETag es el del index.html sin etiquetas: no sirve para esta página.
  out.headers.delete('ETag')
  return out
}

const visibleCategory = async (d1: D1Database, slug: string) => {
  const [category] = await drizzle(d1)
    .select({
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
    })
    .from(categories)
    .where(and(eq(categories.slug, slug), eq(categories.isVisible, true)))
    .limit(1)
  return category
}

export const seoRoute = new Hono<{ Bindings: Env }>()
  .get('/', (c) =>
    render(c, Promise.resolve(), (_, settings, site) => ({
      title: `${settings.businessName} · ${settings.tagline}`,
      shareTitle: settings.businessName,
      description: summary(settings.heroSubtitle || settings.tagline),
      path: '/',
      type: 'website',
      jsonLd: {
        '@type': 'Organization',
        name: settings.businessName,
        description: settings.tagline,
        url: `${site}/`,
        logo: `${site}/icons/icon-512.png`,
        sameAs: [settings.instagramUrl],
      },
    })),
  )
  .get('/producto/:slug', (c) =>
    render(
      c,
      findVisibleProduct(drizzle(c.env.DB), c.req.param('slug')),
      (product, settings, site) => {
        if (!product) return undefined
        const [photo] = shareableImages(product)
        return {
          title: `${product.name} · ${settings.businessName}`,
          shareTitle: product.name,
          description: summary(
            product.shortDescription ||
              product.description ||
              settings.heroSubtitle,
          ),
          path: `/producto/${product.slug}`,
          type: 'product',
          image: photo && { url: photo.url, alt: photo.alt },
          jsonLd: productJsonLd(site, settings, product),
        }
      },
    ),
  )
  .get('/categoria/:slug', (c) =>
    render(
      c,
      visibleCategory(c.env.DB, c.req.param('slug')),
      (category, settings) =>
        category && {
          title: `${category.name} · ${settings.businessName}`,
          shareTitle: category.name,
          description: summary(category.description || settings.heroSubtitle),
          path: `/categoria/${category.slug}`,
          type: 'website',
        },
    ),
  )
  .use('/sitemap.xml', publicCache)
  .get('/sitemap.xml', async (c) => {
    const site = siteUrl(c.env)
    const [cats, prods] = await Promise.all([
      visibleCategories(c.env.DB),
      drizzle(c.env.DB)
        .select({ slug: products.slug, updatedAt: products.updatedAt })
        .from(products)
        .where(eq(products.isVisible, true))
        .orderBy(asc(products.sortOrder)),
    ])
    const url = (path: string, lastmod?: Date) =>
      `<url><loc>${esc(site + path)}</loc>${lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : ''}</url>`
    const body = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      url('/'),
      ...cats.map((cat) => url(`/categoria/${cat.slug}`)),
      ...prods.map((p) => url(`/producto/${p.slug}`, p.updatedAt)),
      '</urlset>',
    ].join('\n')
    return c.body(body, 200, { 'Content-Type': 'application/xml' })
  })
  .use('/robots.txt', publicCache)
  .get('/robots.txt', (c) =>
    c.text(
      [
        'User-agent: *',
        'Disallow: /admin',
        'Disallow: /api',
        '',
        `Sitemap: ${siteUrl(c.env)}/sitemap.xml`,
      ].join('\n'),
    ),
  )
  // Para "Agregar a la pantalla de inicio". El nombre sale de settings, como en el resto de la tienda.
  .use('/manifest.webmanifest', publicCache)
  .get('/manifest.webmanifest', async (c) => {
    const s = await readSettings(c.env.DB)
    const icon = (size: number, purpose?: string) => ({
      src: `/icons/icon-${size}.png`,
      sizes: `${size}x${size}`,
      type: 'image/png',
      ...(purpose && { purpose }),
    })
    return c.json(
      {
        name: s.businessName,
        short_name: s.businessName,
        description: s.tagline,
        lang: 'es-AR',
        start_url: '/',
        display: 'standalone',
        background_color: '#FBF7EF', // Papel
        theme_color: '#FBF7EF',
        icons: [icon(192), icon(512), icon(512, 'maskable')],
      },
      200,
      { 'Content-Type': 'application/manifest+json' },
    )
  })
