import { Hono } from 'hono'
import { ApiError, errorHandler } from './middleware/errors'
import { adminRoute } from './routes/admin'
import { categoriesRoute } from './routes/categories'
import { eventsRoute } from './routes/events'
import { health } from './routes/health'
import { imagesRoute } from './routes/images'
import { productsRoute } from './routes/products'
import { seoRoute } from './routes/seo'
import { settingsRoute } from './routes/settings'

const app = new Hono<{ Bindings: Env }>()
  .route('/api/health', health)
  .route('/api/settings', settingsRoute)
  .route('/api/categories', categoriesRoute)
  .route('/api/products', productsRoute)
  .route('/api/events', eventsRoute)
  .route('/api/admin', adminRoute)
  .all('/api/*', () => {
    throw new ApiError(404, 'not_found', 'No existe esa ruta de la API')
  })
  .route('/img', imagesRoute)
  // HTML con etiquetas para compartir y buscadores, sitemap, robots y manifest (rutas en run_worker_first).
  .route('/', seoRoute)
  // Lo que no es /api es la app de React; ASSETS devuelve index.html si el archivo no existe (fallback SPA).
  .all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

app.onError(errorHandler)

export default app
