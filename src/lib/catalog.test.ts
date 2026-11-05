import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Product } from '../shared/catalog-schema'
import {
  getCategories,
  getProductBySlug,
  getProducts,
  getRelatedProducts,
} from './catalog'

// catalog.ts solo arma pedidos a la API y valida lo que vuelve; los filtros y el orden se prueban en worker/routes/public.test.ts.

const product = (id: string, extra: Partial<Product> = {}): Product => ({
  id,
  name: id,
  slug: id,
  shortDescription: '',
  description: '',
  price: null,
  priceFrom: false,
  minQuantity: 1,
  categoryIds: [],
  images: [],
  isFeatured: false,
  isVisible: true,
  sortOrder: 1,
  ...extra,
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

const list = (items: Product[], total = items.length) =>
  json({ items, total, page: 1, limit: 100 })

// Simula la API: cada pedido se responde con `handler(url)` y queda registrado.
function mockApi(handler: (url: URL) => Response) {
  const calls: URL[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string) => {
      const url = new URL(input, 'http://localhost')
      calls.push(url)
      return handler(url)
    }),
  )
  return calls
}

afterEach(() => vi.unstubAllGlobals())

describe('getProducts', () => {
  it('manda los filtros como query params y limpia la búsqueda', async () => {
    const calls = mockApi(() => list([product('a')]))
    await getProducts({
      categorySlug: 'bolsas',
      search: '  tarjeta ',
      featured: true,
    })
    expect(calls[0].pathname).toBe('/api/products')
    expect(Object.fromEntries(calls[0].searchParams)).toEqual({
      category: 'bolsas',
      q: 'tarjeta',
      featured: '1',
      page: '1',
      limit: '100',
    })
  })

  it('sin filtros no manda category, q ni featured', async () => {
    const calls = mockApi(() => list([]))
    await getProducts({ search: '   ' })
    expect([...calls[0].searchParams.keys()]).toEqual(['page', 'limit'])
  })

  it('junta todas las páginas hasta llegar al total', async () => {
    const calls = mockApi((url) =>
      url.searchParams.get('page') === '1'
        ? list([product('a'), product('b')], 3)
        : list([product('c')], 3),
    )
    const result = await getProducts()
    expect(result.map((p) => p.id)).toEqual(['a', 'b', 'c'])
    expect(calls).toHaveLength(2)
  })

  it('si la API responde error, falla (el estado de error de la pantalla lo atrapa)', async () => {
    mockApi(() => json({ error: { code: 'internal_error' } }, 500))
    await expect(getProducts()).rejects.toThrow('500')
  })

  it('si la respuesta no cumple el contrato, falla', async () => {
    mockApi(() => json({ items: [{ id: 'x' }], total: 1, page: 1, limit: 100 }))
    await expect(getProducts()).rejects.toThrow()
  })
})

describe('getProductBySlug', () => {
  it('devuelve el producto, o null si la API responde 404', async () => {
    mockApi((url) =>
      url.pathname === '/api/products/taza'
        ? json(product('taza'))
        : json({ error: { code: 'not_found' } }, 404),
    )
    expect((await getProductBySlug('taza'))?.id).toBe('taza')
    expect(await getProductBySlug('no-existe')).toBeNull()
  })

  it('codifica el slug en la URL', async () => {
    const calls = mockApi(() => json({}, 404))
    await getProductBySlug('a/b?c')
    expect(calls[0].pathname).toBe('/api/products/a%2Fb%3Fc')
  })

  it('un error que no es 404 se propaga', async () => {
    mockApi(() => json({}, 500))
    await expect(getProductBySlug('taza')).rejects.toThrow()
  })
})

describe('getCategories', () => {
  it('valida el productCount de cada categoría', async () => {
    mockApi(() =>
      json([
        {
          id: 'c1',
          name: 'Bolsas',
          slug: 'bolsas',
          sortOrder: 1,
          isVisible: true,
          productCount: 2,
        },
      ]),
    )
    expect((await getCategories())[0].productCount).toBe(2)
  })
})

describe('getRelatedProducts', () => {
  it('junta los de las categorías del producto, sin el propio y sin repetidos', async () => {
    const categories = ['c1', 'c2'].map((id, i) => ({
      id,
      name: id,
      slug: id,
      sortOrder: i,
      isVisible: true,
      productCount: 2,
    }))
    const calls = mockApi((url) => {
      if (url.pathname === '/api/categories') return json(categories)
      return url.searchParams.get('category') === 'c1'
        ? list([product('self'), product('a'), product('b')])
        : list([product('b'), product('c')])
    })
    const self = product('self', { categoryIds: ['c1', 'c2'] })
    const related = await getRelatedProducts(self, 4)
    expect(related.map((p) => p.id)).toEqual(['a', 'b', 'c'])
    // Pide limit + 1 por categoría: aunque el propio producto venga en la lista, sobran los necesarios.
    expect(calls.at(-1)!.searchParams.get('limit')).toBe('5')
  })

  it('un producto sin categorías visibles no tiene relacionados', async () => {
    mockApi(() => json([]))
    expect(
      await getRelatedProducts(product('x', { categoryIds: ['c9'] })),
    ).toEqual([])
  })
})
