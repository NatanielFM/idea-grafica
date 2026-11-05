import { and, desc, eq, gt, gte, ne, sql, sum } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import type { Stats } from '../../src/shared/admin-schema'
import { EventSchema } from '../../src/shared/api-schema'
import { dailyStats, products } from '../db/schema'
import { ApiError } from '../middleware/errors'
import { parseBody } from '../middleware/validate'

// El día de los contadores es el de Posadas, no el de UTC: un pedido a las 22 h cuenta para ese día.
export const argentinaDay = (offsetDays = 0, now = Date.now()) =>
  new Date(now + offsetDays * 86_400_000).toLocaleDateString('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
  })

// POST /api/events { type, productIds }: público, sin cookies ni datos de la persona. Un aviso es UNA consulta:
// suma 1 a la fila de cada producto del día y a la del total (product_id ''), creándolas si no existen (upsert).
// Solo cuentan productos visibles que existen: un id inventado no escribe nada. Los ids viajan como un solo
// parámetro JSON (json_each), así no se pasa del tope de 100 parámetros de D1.
export const eventsRoute = new Hono<{ Bindings: Env }>().post(
  '/',
  bodyLimit({
    maxSize: 8 * 1024,
    onError: () => {
      throw new ApiError(413, 'payload_too_large', 'El envío es muy grande')
    },
  }),
  async (c) => {
    // Límite básico por IP (wrangler.jsonc, ratelimits): sin esto, un bot podría gastar las escrituras de D1.
    const ip = c.req.header('CF-Connecting-IP') ?? 'sin-ip'
    const { success } = await c.env.EVENTS_LIMITER.limit({ key: ip })
    if (!success)
      throw new ApiError(429, 'too_many_requests', 'Demasiados avisos seguidos')
    const { type, productIds } = await parseBody(EventSchema, c.req)
    const day = argentinaDay()
    const orders = type === 'order' ? 1 : 0
    const inquiries = 1 - orders
    const ids = JSON.stringify(productIds)
    const known = sql`SELECT id FROM ${products} WHERE is_visible = 1 AND id IN (SELECT value FROM json_each(${ids}))`
    // "WHERE true": SQLite lo pide para no confundir el ON CONFLICT con el ON de un JOIN.
    await drizzle(c.env.DB).run(sql`
      INSERT INTO ${dailyStats} (day, product_id, orders, inquiries)
      SELECT * FROM (
        SELECT ${day}, id, ${orders}, ${inquiries} FROM (${known})
        UNION ALL
        SELECT ${day}, '', ${orders}, ${inquiries} WHERE EXISTS (${known})
      ) WHERE true
      ON CONFLICT (day, product_id) DO UPDATE SET
        orders = orders + excluded.orders,
        inquiries = inquiries + excluded.inquiries`)
    return c.body(null, 204)
  },
)

// Para la pantalla Resumen del panel (GET /api/admin/stats): totales de 30 días y los 5 más consultados.
export async function readStats(d1: D1Database): Promise<Stats> {
  const db = drizzle(d1)
  const from = argentinaDay(-29)
  const recent = gte(dailyStats.day, from)
  const [[totals], top] = await db.batch([
    db
      .select({
        orders: sum(dailyStats.orders).mapWith(Number),
        inquiries: sum(dailyStats.inquiries).mapWith(Number),
      })
      .from(dailyStats)
      .where(and(recent, eq(dailyStats.productId, ''))),
    db
      .select({
        productId: dailyStats.productId,
        name: products.name,
        inquiries: sum(dailyStats.inquiries).mapWith(Number),
        orders: sum(dailyStats.orders).mapWith(Number),
      })
      .from(dailyStats)
      .leftJoin(products, eq(products.id, dailyStats.productId))
      .where(and(recent, ne(dailyStats.productId, '')))
      .groupBy(dailyStats.productId)
      .having(gt(sum(dailyStats.inquiries), 0))
      .orderBy(desc(sum(dailyStats.inquiries)), desc(sum(dailyStats.orders)))
      .limit(5),
  ])
  return {
    from,
    to: argentinaDay(),
    // sum() de ninguna fila es NULL: sin avisos todavía, 0.
    orders: totals?.orders || 0,
    inquiries: totals?.inquiries || 0,
    topProducts: top,
  }
}
