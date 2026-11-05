import { env, exports } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  AdminProductListSchema,
  AdminProductSchema,
} from '../../src/shared/admin-schema'
import {
  asAdmin,
  expectInvalidBody,
  resetUpdatedAt,
  updatedAt,
} from '../test/admin'
import { seedTestData } from '../test/seed'

beforeEach(() => seedTestData(env.DB))

const list = async (query = '') => {
  const res = await asAdmin(`/api/admin/products${query}`)
  expect(res.status).toBe(200)
  return AdminProductListSchema.parse(await res.json())
}
const ids = async (query: string) => (await list(query)).items.map((p) => p.id)

const send = async (path: string, method: string, body?: unknown) => {
  const res = await asAdmin(`/api/admin/products${path}`, method, body)
  const product: unknown = res.status === 204 ? null : await res.json()
  return { status: res.status, product }
}
const parse = (body: unknown) => AdminProductSchema.parse(body)

const r2Key = 'products/00000000-0000-4000-8000-00000000000a.webp'
const image = {
  url: `/img/${r2Key}`,
  thumbUrl: `/img/${r2Key.replace('.webp', '-thumb.webp')}`,
  r2Key,
  alt: 'Taza mágica',
  sortOrder: 1,
}

describe('GET /api/admin/products', () => {
  it('lista todos (también ocultos), con categorías ocultas y datos de R2', async () => {
    const body = await list()
    expect(body.items.map((p) => p.id)).toEqual([
      'tarjetas',
      'tarjeton',
      'bolsa',
      'escondido',
      'taza',
    ])
    expect(body).toMatchObject({ total: 5, page: 1, limit: 24 })
    const byId = Object.fromEntries(body.items.map((p) => [p.id, p]))
    expect(byId.bolsa.categoryIds).toEqual(['bolsas', 'oculta'])
    expect(byId.taza.images[0]).toEqual({
      url: '/a.svg',
      thumbUrl: null,
      r2Key: null,
      alt: 'primera',
      sortOrder: 1,
    })
  })

  it.each([
    ['?visibility=hidden', ['escondido']],
    ['?visibility=visible', ['tarjetas', 'tarjeton', 'bolsa', 'taza']],
    ['?category=tarjetas', ['tarjetas', 'tarjeton']],
    ['?category=oculta', ['bolsa']],
    ['?uncategorized=1', ['taza']],
    ['?q=SECRETA', ['escondido']],
    ['?q=tarjeta&visibility=visible', ['tarjetas', 'tarjeton']],
    ['?limit=2&page=2', ['bolsa', 'escondido']],
  ])('filtro %s', async (query, expected) => {
    expect(await ids(query)).toEqual(expected)
  })

  it('el total es el de toda la búsqueda, no el de la página', async () => {
    expect(await list('?limit=2&visibility=visible')).toMatchObject({
      total: 4,
      limit: 2,
    })
  })

  it.each(['?visibility=todos', '?uncategorized=0', '?page=0', '?limit=101'])(
    'query inválida %s: 400',
    async (query) => {
      const res = await asAdmin(`/api/admin/products${query}`)
      expect(res.status).toBe(400)
    },
  )
})

describe('GET /api/admin/products/:id', () => {
  it('devuelve también un producto oculto; 404 si no existe', async () => {
    const { status, product } = await send('/escondido', 'GET')
    expect(status).toBe(200)
    expect(parse(product)).toMatchObject({
      isVisible: false,
      categoryIds: ['vacia'],
    })
    expect((await send('/no-existe', 'GET')).status).toBe(404)
  })
})

describe('POST /api/admin/products', () => {
  it('crea con slug, search_text, categorías e imágenes', async () => {
    const { status, product } = await send('', 'POST', {
      name: 'Taza mágica',
      shortDescription: 'Cambia de color',
      price: 7000,
      priceFrom: true,
      categoryIds: ['oculta', 'bolsas'],
      images: [image],
    })
    expect(status).toBe(201)
    const created = parse(product)
    expect(created).toMatchObject({
      name: 'Taza mágica',
      slug: 'taza-magica',
      price: 7000,
      priceFrom: true,
      minQuantity: 1,
      isVisible: true,
      isFeatured: false,
      categoryIds: ['bolsas', 'oculta'],
      images: [image],
    })
    expect(await ids('?q=MAGICA color')).toEqual([created.id])
  })

  it('si el slug ya existe agrega -2, -3', async () => {
    const slugOf = async () =>
      parse((await send('', 'POST', { name: 'Taza' })).product).slug
    expect(await slugOf()).toBe('taza-2')
    expect(await slugOf()).toBe('taza-3')
  })

  it('con slug explícito lo usa; si lo tiene otro producto: 409', async () => {
    const made = await send('', 'POST', { name: 'Taza', slug: 'mi-taza' })
    expect(parse(made.product).slug).toBe('mi-taza')
    const clash = await send('', 'POST', { name: 'Otra', slug: 'mi-taza' })
    expect(clash.status).toBe(409)
    await expectInvalidBody(
      await asAdmin('/api/admin/products', 'POST', {
        name: 'X',
        slug: 'No Valido',
      }),
    )
  })

  it.each([
    ['sin nombre', {}],
    ['"Desde" sin precio', { name: 'X', priceFrom: true }],
    ['precio con decimales', { name: 'X', price: 10.5 }],
    ['cantidad mínima 0', { name: 'X', minQuantity: 0 }],
    ['categoría repetida', { name: 'X', categoryIds: ['bolsas', 'bolsas'] }],
    ['categoría inexistente', { name: 'X', categoryIds: ['no-existe'] }],
    ['imagen sin alt', { name: 'X', images: [{ ...image, alt: '' }] }],
    [
      'imagen de otro dominio',
      { name: 'X', images: [{ ...image, url: 'https://otro.example/a.webp' }] },
    ],
    [
      'clave de R2 que no creó /uploads',
      { name: 'X', images: [{ ...image, r2Key: 'otra-carpeta/x.webp' }] },
    ],
    ['JSON roto', '{"name":'],
  ])('%s: 400', async (_, body) => {
    await expectInvalidBody(await asAdmin('/api/admin/products', 'POST', body))
  })
})

describe('PUT /api/admin/products/:id', () => {
  it('reemplaza datos, categorías e imágenes; conserva el slug; actualiza search_text y updated_at', async () => {
    await resetUpdatedAt()
    const { status, product } = await send('/taza', 'PUT', {
      name: 'Mate imperial',
      categoryIds: ['bolsas'],
      images: [image],
    })
    expect(status).toBe(200)
    expect(parse(product)).toMatchObject({
      id: 'taza',
      slug: 'taza',
      name: 'Mate imperial',
      price: null,
      categoryIds: ['bolsas'],
      images: [image],
    })
    expect(await ids('?q=imperial')).toEqual(['taza'])
    expect(await ids('?q=ñoña')).toEqual([])
    expect(await updatedAt('products', 'taza')).toBeGreaterThan(0)
  })

  it('cambia el slug si viene uno libre; el suyo propio no choca; el de otro es 409', async () => {
    const renamed = await send('/taza', 'PUT', {
      name: 'Taza',
      slug: 'taza-nueva',
    })
    expect(parse(renamed.product).slug).toBe('taza-nueva')
    const same = await send('/taza', 'PUT', {
      name: 'Taza',
      slug: 'taza-nueva',
    })
    expect(same.status).toBe(200)
    const clash = await send('/taza', 'PUT', { name: 'Taza', slug: 'bolsa' })
    expect(clash.status).toBe(409)
  })

  it('404 si no existe y 400 si el cuerpo es inválido', async () => {
    expect((await send('/no-existe', 'PUT', { name: 'X' })).status).toBe(404)
    await expectInvalidBody(
      await asAdmin('/api/admin/products/taza', 'PUT', { name: '' }),
    )
  })
})

describe('DELETE /api/admin/products/:id', () => {
  it('borra el producto con sus imágenes y vínculos, no sus categorías', async () => {
    expect((await send('/escondido', 'DELETE')).status).toBe(204)
    expect((await send('/escondido', 'GET')).status).toBe(404)
    for (const table of ['product_images', 'product_categories'])
      expect(
        await env.DB.prepare(
          `SELECT count(*) AS n FROM ${table} WHERE product_id = 'escondido'`,
        ).first('n'),
      ).toBe(0)
    const vacia = await env.DB.prepare(
      "SELECT id FROM categories WHERE id = 'vacia'",
    ).first('id')
    expect(vacia).toBe('vacia')
  })

  it('404 si no existe', async () => {
    expect((await send('/no-existe', 'DELETE')).status).toBe(404)
  })
})

describe('POST /api/admin/products/:id/duplicate', () => {
  it('crea una copia oculta con "(copia)" en el nombre, mismas categorías e imágenes', async () => {
    const { status, product } = await send('/taza/duplicate', 'POST')
    expect(status).toBe(201)
    const copy = parse(product)
    expect(copy).toMatchObject({
      name: 'Taza 100% ñoña (copia)',
      slug: 'taza-100-nona-copia',
      isVisible: false,
      images: [
        { url: '/a.svg', alt: 'primera' },
        { url: '/b.svg', alt: 'segunda' },
      ],
    })
    expect(copy.id).not.toBe('taza')
    expect(
      parse((await send('/bolsa/duplicate', 'POST')).product),
    ).toMatchObject({
      categoryIds: ['bolsas', 'oculta'],
      isFeatured: true,
      isVisible: false,
    })
    expect((await list()).total).toBe(7)
  })

  it('404 si no existe', async () => {
    expect((await send('/no-existe/duplicate', 'POST')).status).toBe(404)
  })
})

describe('PATCH /api/admin/products/:id', () => {
  it('cambia solo isVisible e isFeatured, y la tienda deja de mostrarlo', async () => {
    await resetUpdatedAt()
    const { status, product } = await send('/tarjetas', 'PATCH', {
      isVisible: false,
      isFeatured: true,
    })
    expect(status).toBe(200)
    expect(parse(product)).toMatchObject({
      name: 'Tarjetas personales',
      price: 9000,
      isVisible: false,
      isFeatured: true,
    })
    expect(await updatedAt('products', 'tarjetas')).toBeGreaterThan(0)
    const store = await exports.default.fetch(
      'http://localhost/api/products/tarjetas',
    )
    expect(store.status).toBe(404)
  })

  it('un solo campo también vale', async () => {
    const { product } = await send('/tarjeton', 'PATCH', { isFeatured: false })
    expect(parse(product)).toMatchObject({ isFeatured: false, isVisible: true })
  })

  it.each([{}, { isVisible: 'no' }, { name: 'Otro nombre' }])(
    'cuerpo inválido %j: 400',
    async (body) => {
      await expectInvalidBody(
        await asAdmin('/api/admin/products/tarjetas', 'PATCH', body),
      )
    },
  )

  it('404 si no existe', async () => {
    expect(
      (await send('/no-existe', 'PATCH', { isVisible: true })).status,
    ).toBe(404)
  })
})
