import { env } from 'cloudflare:workers'
import { beforeAll, describe, expect, it } from 'vitest'
import app from '../index'
import { seedTestData } from '../test/seed'
import { headTags } from './seo'

// En los tests no hay archivos estáticos: ASSETS devuelve un index.html mínimo, como el de Vite.
const shell =
  '<!doctype html><html><head><title>Idea Gráfica</title></head><body><div id="root"></div></body></html>'
const testEnv = {
  ...env,
  ASSETS: {
    fetch: async () =>
      new Response(shell, {
        headers: { 'Content-Type': 'text/html', ETag: '"index"' },
      }),
  },
}
const site = env.SITE_URL.replace(/\/+$/, '')

const html = async (path: string, status = 200) => {
  const res = await app.request(path, {}, testEnv)
  expect(res.status).toBe(status)
  const body = await res.text()
  const doc = {
    body,
    title: body.match(/<title>(.*?)<\/title>/)?.[1],
    meta: (key: string) =>
      body.match(
        new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)">`),
      )?.[1],
    jsonLd: () =>
      JSON.parse(
        body.match(
          /<script type="application\/ld\+json">(.*?)<\/script>/,
        )?.[1] ?? 'null',
      ) as Record<string, unknown> | null,
  }
  return { res, ...doc }
}

beforeAll(() => seedTestData(env.DB))

describe('páginas con etiquetas para compartir', () => {
  it('inicio: título con el lema, imagen por defecto y Organization con el Instagram', async () => {
    const page = await html('/')
    expect(page.title).toBe('Idea Gráfica · Hacemos realidad tus ideas')
    expect(page.meta('og:url')).toBe(`${site}/`)
    expect(page.meta('og:type')).toBe('website')
    expect(page.meta('og:image')).toBe(`${site}/og-default.png`)
    expect(page.meta('og:image:width')).toBe('1200')
    expect(page.body).toContain(`<link rel="canonical" href="${site}/">`)
    expect(page.jsonLd()).toMatchObject({
      '@type': 'Organization',
      name: 'Idea Gráfica',
      sameAs: ['https://www.instagram.com/ideagraficaposadas/'],
    })
    // El ETag del index.html no corresponde a esta página.
    expect(page.res.headers.get('ETag')).toBeNull()
  })

  it('producto con precio: og:type product, URL absoluta y Offer en ARS', async () => {
    const page = await html('/producto/tarjetas')
    expect(page.title).toBe('Tarjetas personales · Idea Gráfica')
    expect(page.meta('og:title')).toBe('Tarjetas personales')
    expect(page.meta('og:type')).toBe('product')
    expect(page.meta('og:url')).toBe(`${site}/producto/tarjetas`)
    expect(page.meta('twitter:card')).toBe('summary_large_image')
    expect(page.jsonLd()).toMatchObject({
      '@type': 'Product',
      name: 'Tarjetas personales',
      offers: { '@type': 'Offer', price: 9000, priceCurrency: 'ARS' },
    })
  })

  it('"Desde": AggregateOffer con el precio mínimo', async () => {
    const page = await html('/producto/tarjeton')
    expect(page.jsonLd()?.offers).toMatchObject({
      '@type': 'AggregateOffer',
      lowPrice: 5000,
    })
  })

  it('sin precio no hay offers; con fotos SVG, la imagen por defecto', async () => {
    const page = await html('/producto/taza')
    expect(page.jsonLd()).not.toHaveProperty('offers')
    expect(page.meta('og:image')).toBe(`${site}/og-default.png`)
  })

  it('categoría visible: su nombre en el título', async () => {
    const page = await html('/categoria/tarjetas')
    expect(page.title).toBe('Tarjetas · Idea Gráfica')
    expect(page.meta('og:url')).toBe(`${site}/categoria/tarjetas`)
  })

  it.each(['/producto/escondido', '/producto/no-existe', '/categoria/oculta'])(
    '%s: 404 con noindex y sin datos',
    async (path) => {
      const page = await html(path, 404)
      expect(page.body).toContain('<meta name="robots" content="noindex">')
      expect(page.meta('og:title')).toBeUndefined()
    },
  )
})

describe('headTags', () => {
  it('escapa lo que escribe la dueña: comillas en atributos y </script> en el JSON-LD', () => {
    const tags = headTags(
      site,
      {
        businessName: 'Idea "Gráfica"',
        tagline: 'x',
        whatsappNumber: '5493765497890',
        instagramUrl: 'https://www.instagram.com/x/',
        marqueeMessages: [],
        heroTitle: 'x',
        heroSubtitle: 'x',
      },
      {
        title: 't',
        shareTitle: '"><script>alert(1)</script>',
        description: 'd',
        path: '/',
        type: 'website',
        jsonLd: { name: '</script><script>alert(1)</script>' },
      },
    )
    expect(tags).not.toContain('<script>alert')
    expect(tags).toContain('content="&#34;&#62;&#60;script&#62;')
    expect(tags).toContain('\\u003c/script>')
  })
})

describe('sitemap, robots y manifest', () => {
  it('sitemap.xml: inicio, categorías y productos visibles con URLs absolutas', async () => {
    const res = await app.request('/sitemap.xml', {}, testEnv)
    expect(res.headers.get('Content-Type')).toContain('application/xml')
    const xml = await res.text()
    expect(xml).toContain(`<loc>${site}/</loc>`)
    expect(xml).toContain(`<loc>${site}/producto/tarjetas</loc>`)
    expect(xml).toContain(`<loc>${site}/categoria/tarjetas</loc>`)
    expect(xml).not.toContain('escondido')
    expect(xml).not.toContain('/categoria/oculta')
    expect(xml).not.toContain('/categoria/vacia') // sin productos visibles
  })

  it('robots.txt: excluye /admin y /api y apunta al sitemap', async () => {
    const text = await (await app.request('/robots.txt', {}, testEnv)).text()
    expect(text).toContain('Disallow: /admin')
    expect(text).toContain('Disallow: /api')
    expect(text).toContain(`Sitemap: ${site}/sitemap.xml`)
  })

  it('manifest: nombre de settings e íconos de la bombita', async () => {
    const res = await app.request('/manifest.webmanifest', {}, testEnv)
    expect(await res.json()).toMatchObject({
      name: 'Idea Gráfica',
      icons: [
        { src: '/icons/icon-192.png' },
        { src: '/icons/icon-512.png' },
        { purpose: 'maskable' },
      ],
    })
  })
})

describe('Cloudflare Web Analytics', () => {
  const body = async (url: string, token: string) =>
    (
      await app.request(url, {}, { ...testEnv, CF_ANALYTICS_TOKEN: token })
    ).text()

  it('en la URL pública va el beacon con el token y spa', async () => {
    expect(await body(`${site}/producto/tarjetas`, 'abc123')).toContain(
      '<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon="{&#34;token&#34;:&#34;abc123&#34;,&#34;spa&#34;:true}"></script>',
    )
  })

  it.each([
    ['desde localhost (desarrollo, tests)', 'http://localhost/', 'abc123'],
    ['sin token', `${site}/`, ''],
  ])('%s: no hay script', async (_, url, token) => {
    expect(await body(url, token)).not.toContain('cloudflareinsights')
  })
})
