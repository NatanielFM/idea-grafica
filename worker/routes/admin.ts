import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import { SettingsSchema } from '../../src/shared/catalog-schema'
import { settings } from '../db/schema'
import { requireAdmin, type AdminEnv } from '../middleware/access'
import { parseBody } from '../middleware/validate'
import { adminCategoriesRoute } from './admin-categories'
import { adminProductsRoute } from './admin-products'
import { uploadsRoute } from './images'
import { readSettings } from './settings'

// Todo lo que se monte acá queda detrás de requireAdmin (lo comprueba admin.test.ts).
export const adminRoute = new Hono<AdminEnv>()
  .use(requireAdmin)
  .get('/me', (c) => c.json({ email: c.var.adminEmail }))
  .route('/categories', adminCategoriesRoute)
  .route('/products', adminProductsRoute)
  .route('/uploads', uploadsRoute)
  .get('/settings', async (c) => c.json(await readSettings(c.env.DB)))
  // Se guardan todas las claves juntas, en un solo INSERT ... ON CONFLICT (un upsert).
  .put('/settings', async (c) => {
    const input = await parseBody(SettingsSchema, c.req)
    await drizzle(c.env.DB)
      .insert(settings)
      .values(Object.entries(input).map(([key, value]) => ({ key, value })))
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: sql`excluded.value` },
      })
    return c.json(input)
  })
