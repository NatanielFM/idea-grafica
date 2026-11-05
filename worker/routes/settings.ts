import { drizzle } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import { SettingsSchema } from '../../src/shared/catalog-schema'
import { settings } from '../db/schema'
import { publicCache } from '../middleware/cache'

// La tabla settings es clave/valor: se arma el objeto y se valida contra el esquema compartido.
export const settingsRoute = new Hono<{ Bindings: Env }>()
  .use(publicCache)
  .get('/', async (c) => {
    const rows = await drizzle(c.env.DB).select().from(settings)
    const parsed = SettingsSchema.safeParse(
      Object.fromEntries(rows.map((r) => [r.key, r.value])),
    )
    // Settings incompletos es un error del servidor (falta correr el seed), no del cliente.
    if (!parsed.success)
      throw new Error('Los settings de la base están incompletos')
    return c.json(parsed.data)
  })
