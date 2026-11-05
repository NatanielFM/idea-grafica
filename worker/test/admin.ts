import { env } from 'cloudflare:workers'
import { expect } from 'vitest'
import app from '../index'

// Simula el ctx.access que pone Cloudflare Access (ver middleware/access.ts).
const adminCtx = {
  waitUntil: () => {},
  passThroughOnException: () => {},
  props: {},
  access: {
    aud: env.ACCESS_AUD,
    getIdentity: async () => ({ email: 'admin@test.local' }),
  },
}

// Pedido como admin desde el panel: el navegador manda Sec-Fetch-Site: same-origin (lo mira el csrf de admin.ts).
// El body puede ser texto crudo (para probar JSON mal formado) o un FormData (multipart).
export const asAdmin = (path: string, method = 'GET', body?: unknown) =>
  app.request(
    path,
    {
      method,
      ...(body instanceof FormData
        ? { body, headers: { 'Sec-Fetch-Site': 'same-origin' } }
        : {
            headers: {
              'Sec-Fetch-Site': 'same-origin',
              ...(body !== undefined && { 'Content-Type': 'application/json' }),
            },
            ...(body !== undefined && {
              body: typeof body === 'string' ? body : JSON.stringify(body),
            }),
          }),
    },
    env,
    adminCtx,
  )

/** updated_at (segundos Unix) de una fila. Los tests lo ponen en 0 antes de escribir. */
export const updatedAt = (table: 'products' | 'categories', id: string) =>
  env.DB.prepare(`SELECT updated_at FROM ${table} WHERE id = ?`)
    .bind(id)
    .first<number>('updated_at')

export const resetUpdatedAt = () =>
  env.DB.batch([
    env.DB.prepare('UPDATE products SET updated_at = 0'),
    env.DB.prepare('UPDATE categories SET updated_at = 0'),
  ])

export const expectInvalidBody = async (res: Response) => {
  expect(res.status).toBe(400)
  expect(await res.json()).toMatchObject({ error: { code: 'invalid_body' } })
}
