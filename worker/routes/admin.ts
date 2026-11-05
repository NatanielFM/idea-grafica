import { Hono } from 'hono'
import { requireAdmin, type AdminEnv } from '../middleware/access'

// Todo lo que se monte acá queda detrás de requireAdmin (lo comprueba admin.test.ts).
export const adminRoute = new Hono<AdminEnv>()
  .use(requireAdmin)
  .get('/me', (c) => c.json({ email: c.var.adminEmail }))
