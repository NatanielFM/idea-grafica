import { inArray, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { csrf } from 'hono/csrf'
import { MAX_UPLOAD_BYTES } from '../../src/shared/admin-schema'
import { SettingsSchema } from '../../src/shared/catalog-schema'
import { settings } from '../db/schema'
import { requireAdmin, type AdminEnv } from '../middleware/access'
import { ApiError } from '../middleware/errors'
import { parseBody } from '../middleware/validate'
import { adminCategoriesRoute } from './admin-categories'
import { adminProductsRoute } from './admin-products'
import { readStats } from './events'
import { uploadsRoute } from './images'
import { readSettings } from './settings'

// Todo lo que se monte acá queda detrás de requireAdmin (lo comprueba admin.test.ts).
export const adminRoute = new Hono<AdminEnv>()
  // Datos del panel: que ni el navegador ni un proxy los guarden.
  .use(async (c, next) => {
    await next()
    c.header('Cache-Control', 'no-store')
  })
  .use(requireAdmin)
  // Como el CsrfFilter de Spring: un formulario de otro sitio (multipart, text/plain o sin cuerpo) no puede
  // escribir aunque el navegador mande la cookie de Access. Los JSON los cubre parseBody (exige application/json).
  .use(csrf())
  // Antes de leer el cuerpo: la subida más grande son dos fotos de 5 MB y algo de multipart.
  .use(
    bodyLimit({
      maxSize: 2 * MAX_UPLOAD_BYTES + 64 * 1024,
      onError: () => {
        throw new ApiError(413, 'payload_too_large', 'El envío es muy grande')
      },
    }),
  )
  .get('/me', (c) => c.json({ email: c.var.adminEmail }))
  .route('/categories', adminCategoriesRoute)
  .route('/products', adminProductsRoute)
  .route('/uploads', uploadsRoute)
  .get('/settings', async (c) => c.json(await readSettings(c.env.DB)))
  .get('/stats', async (c) => c.json(await readStats(c.env.DB)))
  // Se guardan todas las claves juntas, en un solo INSERT ... ON CONFLICT (un upsert).
  // Las claves opcionales que no vienen (hoy, heroPhoto) se borran: así se quita la foto.
  .put('/settings', async (c) => {
    const input = await parseBody(SettingsSchema, c.req)
    const before = await readSettings(c.env.DB)
    const missing = Object.keys(SettingsSchema.shape).filter(
      (key) => !(key in input),
    )
    const db = drizzle(c.env.DB)
    await db.batch([
      db
        .insert(settings)
        .values(Object.entries(input).map(([key, value]) => ({ key, value })))
        .onConflictDoUpdate({
          target: settings.key,
          set: { value: sql`excluded.value` },
        }),
      db.delete(settings).where(inArray(settings.key, missing)),
    ])
    // La foto reemplazada o quitada ya no la usa nadie: se borra de R2 (después de guardar, nunca antes).
    const old = before.heroPhoto
    if (old && old.url !== input.heroPhoto?.url)
      await c.env.IMAGES.delete(
        [old.url, old.thumbUrl].map((u) => u.replace(/^\/img\//, '')),
      )
    return c.json(input)
  })
