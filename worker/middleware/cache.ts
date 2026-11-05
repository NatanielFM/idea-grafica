import type { MiddlewareHandler } from 'hono'

// Las respuestas públicas se pueden guardar 60 segundos en el navegador: menos consultas a D1.
// El CDN no guarda lo que responde un Worker (eso pediría la Cache API, que en workers.dev no funciona).
// Solo las exitosas; un 400 o un 404 no se cachean.
export const publicCache: MiddlewareHandler = async (c, next) => {
  await next()
  if (c.res.ok) c.header('Cache-Control', 'public, max-age=60')
}
