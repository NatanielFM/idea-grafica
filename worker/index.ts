import { Hono } from 'hono'
import { ApiError, errorHandler } from './middleware/errors'
import { categoriesRoute } from './routes/categories'
import { health } from './routes/health'
import { productsRoute } from './routes/products'
import { settingsRoute } from './routes/settings'

const app = new Hono<{ Bindings: Env }>()
  .route('/api/health', health)
  .route('/api/settings', settingsRoute)
  .route('/api/categories', categoriesRoute)
  .route('/api/products', productsRoute)
  .all('/api/*', () => {
    throw new ApiError(404, 'not_found', 'No existe esa ruta de la API')
  })
  // Lo que no es /api es la app de React; ASSETS devuelve index.html si el archivo no existe (fallback SPA).
  .all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

app.onError(errorHandler)

export default app
