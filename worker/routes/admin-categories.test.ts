import { env } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import { AdminCategorySchema } from '../../src/shared/admin-schema'
import {
  asAdmin,
  expectInvalidBody,
  resetUpdatedAt,
  updatedAt,
} from '../test/admin'
import { seedTestData } from '../test/seed'

beforeEach(() => seedTestData(env.DB))

const list = async () => {
  const res = await asAdmin('/api/admin/categories')
  expect(res.status).toBe(200)
  return AdminCategorySchema.array().parse(await res.json())
}

const create = async (body: unknown) => {
  const res = await asAdmin('/api/admin/categories', 'POST', body)
  expect(res.status).toBe(201)
  return AdminCategorySchema.parse(await res.json())
}

describe('GET /api/admin/categories', () => {
  it('todas (ocultas y vacías también), por sortOrder, contando también productos ocultos', async () => {
    expect(
      (await list()).map((c) => [c.id, c.isVisible, c.productCount]),
    ).toEqual([
      ['tarjetas', true, 2],
      ['bolsas', true, 1],
      ['oculta', false, 1],
      ['vacia', true, 1], // su único producto está oculto
    ])
  })
})

describe('POST /api/admin/categories', () => {
  it('crea con slug automático, al final de la lista y sin productos', async () => {
    const created = await create({
      name: '  Álbumes de Fotos ',
      description: 'Para recuerdos',
    })
    expect(created).toMatchObject({
      name: 'Álbumes de Fotos',
      slug: 'albumes-de-fotos',
      description: 'Para recuerdos',
      sortOrder: 5,
      isVisible: true,
      productCount: 0,
    })
    expect((await list()).at(-1)?.id).toBe(created.id)
  })

  it('si el slug ya existe agrega -2, -3', async () => {
    expect((await create({ name: 'Tarjetas' })).slug).toBe('tarjetas-2')
    expect((await create({ name: 'TARJETAS' })).slug).toBe('tarjetas-3')
  })

  it.each([{}, { name: '   ' }, { name: 'X', isVisible: 'si' }, '{roto'])(
    'cuerpo inválido %j: 400',
    async (body) => {
      await expectInvalidBody(
        await asAdmin('/api/admin/categories', 'POST', body),
      )
    },
  )
})

describe('PUT /api/admin/categories/:id', () => {
  it('renombra y oculta; conserva el slug y actualiza updated_at', async () => {
    await resetUpdatedAt()
    const res = await asAdmin('/api/admin/categories/tarjetas', 'PUT', {
      name: 'Invitaciones',
      isVisible: false,
    })
    expect(res.status).toBe(200)
    const body = AdminCategorySchema.parse(await res.json())
    expect(body).toMatchObject({
      id: 'tarjetas',
      name: 'Invitaciones',
      slug: 'tarjetas',
      isVisible: false,
      productCount: 2,
    })
    expect(body).not.toHaveProperty('description') // no vino: se borra
    expect(await updatedAt('categories', 'tarjetas')).toBeGreaterThan(0)
  })

  it('404 si no existe y 400 si el cuerpo es inválido', async () => {
    const res = await asAdmin('/api/admin/categories/no-existe', 'PUT', {
      name: 'X',
    })
    expect(res.status).toBe(404)
    await expectInvalidBody(
      await asAdmin('/api/admin/categories/tarjetas', 'PUT', { name: '' }),
    )
  })
})

describe('DELETE /api/admin/categories/:id', () => {
  it('no borra productos y devuelve cuántos quedaron sin categoría', async () => {
    await resetUpdatedAt()
    const res = await asAdmin('/api/admin/categories/tarjetas', 'DELETE')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ uncategorizedProducts: 2 })
    expect((await list()).map((c) => c.id)).toEqual([
      'bolsas',
      'oculta',
      'vacia',
    ])
    expect(
      await env.DB.prepare('SELECT count(*) AS n FROM products').first('n'),
    ).toBe(5)
    expect(await updatedAt('products', 'tarjeton')).toBeGreaterThan(0)
    expect(await updatedAt('products', 'taza')).toBe(0) // no estaba en la categoría
  })

  it('un producto que sigue en otra categoría no cuenta', async () => {
    const res = await asAdmin('/api/admin/categories/bolsas', 'DELETE')
    expect(await res.json()).toEqual({ uncategorizedProducts: 0 }) // la bolsa sigue en "oculta"
  })

  it('404 si no existe', async () => {
    expect(
      (await asAdmin('/api/admin/categories/no-existe', 'DELETE')).status,
    ).toBe(404)
  })
})

describe('PATCH /api/admin/categories/reorder', () => {
  it('cambia el orden y actualiza updated_at', async () => {
    await resetUpdatedAt()
    const res = await asAdmin('/api/admin/categories/reorder', 'PATCH', [
      { id: 'vacia', sortOrder: 1 },
      { id: 'tarjetas', sortOrder: 2 },
      { id: 'bolsas', sortOrder: 3 },
      { id: 'oculta', sortOrder: 4 },
    ])
    expect(res.status).toBe(204)
    expect((await list()).map((c) => c.id)).toEqual([
      'vacia',
      'tarjetas',
      'bolsas',
      'oculta',
    ])
    expect(await updatedAt('categories', 'vacia')).toBeGreaterThan(0)
  })

  it.each([[[]], [[{ id: 'vacia' }]], [{ id: 'vacia', sortOrder: 1 }]])(
    'lista inválida %j: 400',
    async (body) => {
      await expectInvalidBody(
        await asAdmin('/api/admin/categories/reorder', 'PATCH', body),
      )
    },
  )
})
