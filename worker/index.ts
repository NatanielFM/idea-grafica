import { Hono } from 'hono'
import { ApiError, errorHandler } from './middleware/errors'
import { health } from './routes/health'

const app = new Hono<{ Bindings: Env }>()
  .route('/api/health', health)
  .all('/api/*', () => {
    throw new ApiError(404, 'not_found', 'No existe esa ruta de la API')
  })
  // Lo que no es /api es la app de React; ASSETS devuelve index.html si el archivo no existe (fallback SPA).
  .all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

app.onError(errorHandler)

export default app
