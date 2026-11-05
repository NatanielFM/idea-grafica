import { env, exports } from 'cloudflare:workers'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  ProductListSchema,
  PublicCategorySchema,
} from '../../src/shared/api-schema'
import { ProductSchema, SettingsSchema } from '../../src/shared/catalog-schema'
import app from '../index'
import { seedTestData } from '../test/seed'

const get = (path: string) => exports.default.fetch(`http://localhost${path}`)
const list = async (query = '') => {
  const res = await get(`/api/products${query}`)
  expect(res.status).toBe(200)
  return ProductListSchema.parse(await res.json())
}
const slugs = (items: { slug: string }[]) => items.map((i) => i.slug)

beforeAll(() => seedTestData(env.DB))

describe('GET /api/settings', () => {
  it('devuelve los settings con el formato compartido', async () => {
    const res = await get('/api/settings')
    expect(res.status).toBe(200)
    const settings = SettingsSchema.parse(await res.json())
    expect(settings.marqueeMessages).toEqual(['Aviso 1', 'Aviso 2'])
  })
})

describe('GET /api/categories', () => {
  it('solo visibles y con productos visibles, por sortOrder, con productCount', async () => {
    const res = await get('/api/categories')
    expect(res.status).toBe(200)
    const body = PublicCategorySchema.array().parse(await res.json())
    // "oculta" está oculta; "vacia" solo tiene un producto oculto
    expect(body.map((c) => [c.slug, c.productCount])).toEqual([
      ['tarjetas', 2],
      ['bolsas', 1],
    ])
    expect(body[0].description).toBe('Para eventos')
    expect(body[1]).not.toHaveProperty('description')
  })
})

describe('GET /api/products', () => {
  it('lista solo productos visibles, ordenados, con { items, total, page, limit }', async () => {
    const body = await list()
    expect(slugs(body.items)).toEqual(['tarjetas', 'tarjeton', 'bolsa', 'taza'])
    expect(body).toMatchObject({ total: 4, page: 1, limit: 24 })
  })

  it('trae imágenes ordenadas y solo categorías visibles', async () => {
    const { items } = await list()
    const bySlug = Object.fromEntries(items.map((p) => [p.slug, p]))
    expect(bySlug.taza.images.map((i) => i.url)).toEqual(['/a.svg', '/b.svg'])
    expect(bySlug.taza.categoryIds).toEqual([]) // sin categorías es válido
    expect(bySlug.bolsa.categoryIds).toEqual(['bolsas']) // "oculta" no se expone
  })

  it('refleja el precio en sus tres formas y la cantidad mínima', async () => {
    const { items } = await list()
    const bySlug = Object.fromEntries(items.map((p) => [p.slug, p]))
    expect(bySlug.tarjetas).toMatchObject({
      price: 9000,
      priceFrom: false,
      minQuantity: 1,
    })
    expect(bySlug.tarjeton).toMatchObject({
      price: 5000,
      priceFrom: true,
      minQuantity: 10,
    })
    expect(bySlug.taza.price).toBeNull()
  })

  it('filtra por categoría; una oculta o inexistente da lista vacía', async () => {
    expect(slugs((await list('?category=bolsas')).items)).toEqual(['bolsa'])
    for (const slug of ['oculta', 'vacia', 'no-existe']) {
      expect(await list(`?category=${slug}`)).toMatchObject({
        items: [],
        total: 0,
      })
    }
  })

  it('filtra por destacados', async () => {
    expect(slugs((await list('?featured=1')).items)).toEqual([
      'tarjeton',
      'bolsa',
    ])
  })

  it('la búsqueda ignora mayúsculas y tildes y exige todas las palabras', async () => {
    expect(slugs((await list('?q=tarjeta')).items)).toEqual([
      'tarjetas',
      'tarjeton',
    ])
    expect(slugs((await list('?q=TARJETÓN')).items)).toEqual(['tarjeton'])
    expect(slugs((await list('?q=tarjeta%20personales')).items)).toEqual([
      'tarjetas',
    ])
    expect(slugs((await list('?q=NOÑA')).items)).toEqual(['taza'])
    expect((await list('?q=secreta')).items).toEqual([]) // el oculto nunca aparece
  })

  it('los comodines de LIKE se buscan como texto', async () => {
    expect(slugs((await list('?q=100%25')).items)).toEqual(['taza'])
    expect(slugs((await list('?q=%25')).items)).toEqual(['taza']) // "%" solo está en la taza
    expect((await list('?q=_')).items).toEqual([])
  })

  it('combina filtros y pagina con el total de toda la búsqueda', async () => {
    expect(
      slugs((await list('?category=tarjetas&q=tarjeta&featured=1')).items),
    ).toEqual(['tarjeton'])
    const page2 = await list('?limit=3&page=2')
    expect(slugs(page2.items)).toEqual(['taza'])
    expect(page2).toMatchObject({ total: 4, page: 2, limit: 3 })
    expect((await list('?page=9')).items).toEqual([])
  })

  it.each([
    '?page=0',
    '?page=abc',
    '?limit=0',
    '?limit=101',
    '?featured=0',
    '?category=Con%20Espacios',
    `?q=${'a'.repeat(81)}`,
  ])('query inválida %s: 400 con el formato de error', async (query) => {
    const res = await get(`/api/products${query}`)
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({
      error: { code: 'invalid_query' },
    })
  })

  it('acepta limit=100', async () => {
    expect((await list('?limit=100')).limit).toBe(100)
  })
})

describe('GET /api/products/:slug', () => {
  it('devuelve el producto con imágenes y categorías', async () => {
    const res = await get('/api/products/bolsa')
    expect(res.status).toBe(200)
    expect(ProductSchema.parse(await res.json())).toMatchObject({
      slug: 'bolsa',
      categoryIds: ['bolsas'],
    })
  })

  it('404 con el formato de error si no existe o está oculto', async () => {
    for (const slug of ['no-existe', 'escondido']) {
      const res = await get(`/api/products/${slug}`)
      expect(res.status).toBe(404)
      expect(await res.json()).toMatchObject({ error: { code: 'not_found' } })
    }
  })
})

describe('caché y consultas', () => {
  it('las respuestas exitosas llevan Cache-Control de 60 segundos; los errores no', async () => {
    for (const path of [
      '/api/settings',
      '/api/categories',
      '/api/products',
      '/api/products/taza',
    ]) {
      expect((await get(path)).headers.get('Cache-Control')).toBe(
        'public, max-age=60',
      )
    }
    expect(
      (await get('/api/products?page=0')).headers.get('Cache-Control'),
    ).toBeNull()
    expect(
      (await get('/api/products/no-existe')).headers.get('Cache-Control'),
    ).toBeNull()
  })

  it('sin N+1: listar productos usa 4 consultas, vengan los que vengan', async () => {
    let statements = 0
    const countingDb = new Proxy(env.DB, {
      get(target, prop) {
        const value = Reflect.get(target, prop, target)
        if (typeof value !== 'function') return value
        if (prop !== 'prepare') return value.bind(target)
        return (...args: unknown[]) => {
          statements++
          return value.apply(target, args)
        }
      },
    })
    const res = await app.request(
      '/api/products?limit=100',
      {},
      { ...env, DB: countingDb },
    )
    expect(res.status).toBe(200)
    expect(statements).toBe(4) // total + página + imágenes + categorías
  })
})
