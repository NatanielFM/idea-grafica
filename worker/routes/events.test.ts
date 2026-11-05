import { env } from 'cloudflare:workers'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { StatsSchema } from '../../src/shared/admin-schema'
import app from '../index'
import { asAdmin } from '../test/admin'
import { seedTestData } from '../test/seed'
import { argentinaDay } from './events'

// Cada test usa su propia IP: el límite por IP (wrangler.jsonc, ratelimits) no se reinicia entre tests.
let ip = 0
const post = (body: unknown, type = 'application/json', from = ++ip) =>
  app.request(
    '/api/events',
    {
      method: 'POST',
      headers: {
        'Content-Type': type,
        'CF-Connecting-IP': `203.0.113.${from}`,
      },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    },
    env,
  )

const today = () =>
  env.DB.prepare(
    'SELECT product_id AS id, orders, inquiries FROM daily_stats WHERE day = ? ORDER BY product_id',
  )
    .bind(argentinaDay())
    .all()
    .then((r) => r.results)

beforeAll(() => seedTestData(env.DB))
beforeEach(() => env.DB.exec('DELETE FROM daily_stats'))

describe('POST /api/events', () => {
  it('una consulta suma 1 al producto y al total del día (product_id "")', async () => {
    const res = await post({ type: 'inquiry', productIds: ['taza'] })
    expect(res.status).toBe(204)
    expect(await today()).toEqual([
      { id: '', orders: 0, inquiries: 1 },
      { id: 'taza', orders: 0, inquiries: 1 },
    ])
  })

  it('un pedido con 3 productos es 1 pedido en el total; repetirlo suma en las mismas filas', async () => {
    const order = { type: 'order', productIds: ['tarjetas', 'bolsa', 'taza'] }
    await post(order)
    await post(order)
    await post({ type: 'inquiry', productIds: ['bolsa'] })
    expect(await today()).toEqual([
      { id: '', orders: 2, inquiries: 1 },
      { id: 'bolsa', orders: 2, inquiries: 1 },
      { id: 'tarjetas', orders: 2, inquiries: 0 },
      { id: 'taza', orders: 2, inquiries: 0 },
    ])
  })

  it('ocultos o inexistentes no escriben nada (ni el total)', async () => {
    const res = await post({ type: 'inquiry', productIds: ['escondido', 'x'] })
    expect(res.status).toBe(204)
    expect(await today()).toEqual([])
  })

  it.each([
    ['sin tipo', { productIds: ['taza'] }],
    ['tipo desconocido', { type: 'visita', productIds: ['taza'] }],
    ['sin productos', { type: 'order', productIds: [] }],
    ['repetidos', { type: 'order', productIds: ['taza', 'taza'] }],
    [
      'más de 50',
      {
        type: 'order',
        productIds: Array.from({ length: 51 }, (_, i) => `p${i}`),
      },
    ],
    ['JSON roto', '{"type":'],
  ])('%s: 400 y nada escrito', async (_, body) => {
    expect((await post(body)).status).toBe(400)
    expect(await today()).toEqual([])
  })

  it('como formulario de otro sitio (text/plain): 415', async () => {
    const res = await post(
      { type: 'inquiry', productIds: ['taza'] },
      'text/plain',
    )
    expect(res.status).toBe(415)
  })

  it('más de 30 avisos por minuto desde la misma IP: 429', async () => {
    const statuses = []
    for (let i = 0; i < 31; i++)
      statuses.push(
        (await post({ type: 'inquiry', productIds: ['taza'] }, undefined, 250))
          .status,
      )
    expect(statuses.slice(0, 30).every((s) => s === 204)).toBe(true)
    expect(statuses[30]).toBe(429)
  })

  it('el día es el de Argentina: las 23 h del 5 todavía son el 5', () => {
    // 02:00 UTC del 6 de noviembre = 23:00 del 5 en Posadas.
    expect(argentinaDay(0, Date.UTC(2026, 10, 6, 2))).toBe('2026-11-05')
    expect(argentinaDay(-29, Date.UTC(2026, 10, 6, 2))).toBe('2026-10-07')
  })
})

describe('GET /api/admin/stats', () => {
  it('totales de 30 días y los 5 más consultados (sin los de hace más de 30 días)', async () => {
    const insert = env.DB.prepare(
      'INSERT INTO daily_stats (day, product_id, orders, inquiries) VALUES (?, ?, ?, ?)',
    )
    await env.DB.batch([
      insert.bind(argentinaDay(), '', 3, 9),
      insert.bind(argentinaDay(-5), '', 1, 2),
      insert.bind(argentinaDay(-40), '', 50, 50), // fuera de los 30 días
      insert.bind(argentinaDay(), 'taza', 1, 4),
      insert.bind(argentinaDay(-5), 'taza', 0, 1),
      insert.bind(argentinaDay(), 'bolsa', 2, 3),
      insert.bind(argentinaDay(), 'borrado', 0, 2),
      insert.bind(argentinaDay(), 'tarjetas', 1, 0), // sin consultas: no entra
      insert.bind(argentinaDay(-40), 'tarjeton', 0, 99),
    ])
    const res = await asAdmin('/api/admin/stats')
    expect(res.status).toBe(200)
    const stats = StatsSchema.parse(await res.json())
    expect(stats).toMatchObject({
      from: argentinaDay(-29),
      to: argentinaDay(),
      orders: 4,
      inquiries: 11,
    })
    expect(stats.topProducts).toEqual([
      { productId: 'taza', name: 'Taza 100% ñoña', inquiries: 5, orders: 1 },
      { productId: 'bolsa', name: 'Bolsa kraft', inquiries: 3, orders: 2 },
      { productId: 'borrado', name: null, inquiries: 2, orders: 0 },
    ])
  })

  it('sin avisos todavía: ceros y lista vacía', async () => {
    const stats = StatsSchema.parse(
      await (await asAdmin('/api/admin/stats')).json(),
    )
    expect(stats).toMatchObject({ orders: 0, inquiries: 0, topProducts: [] })
  })
})
