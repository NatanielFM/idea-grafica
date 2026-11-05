import type { MiddlewareHandler } from 'hono'

// Las respuestas públicas se pueden guardar 60 segundos (navegador y CDN de Cloudflare): menos consultas a D1.
// Solo las exitosas; un 400 o un 404 no se cachean.
export const publicCache: MiddlewareHandler = async (c, next) => {
  await next()
  if (c.res.ok) c.header('Cache-Control', 'public, max-age=60')
}
