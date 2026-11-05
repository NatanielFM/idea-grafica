import { exports } from 'cloudflare:workers'
import { Hono } from 'hono'
import { describe, expect, it, vi } from 'vitest'
import { ApiError, errorHandler } from './middleware/errors'

const get = (path: string) => exports.default.fetch(`http://localhost${path}`)

describe('API', () => {
  it('GET /api/health devuelve { ok: true }', async () => {
    const res = await get('/api/health')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
  })

  it('una ruta /api desconocida da 404 con el formato de error', async () => {
    const res = await get('/api/no-existe')
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({
      error: { code: 'not_found', message: 'No existe esa ruta de la API' },
    })
  })
})

describe('errorHandler', () => {
  const app = new Hono()
    .get('/negocio', () => {
      throw new ApiError(409, 'slug_taken', 'Ese slug ya existe')
    })
    .get('/bug', () => {
      throw new Error('detalle interno')
    })
  app.onError(errorHandler)

  it('un ApiError conserva su status y código', async () => {
    const res = await app.request('/negocio')
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({
      error: { code: 'slug_taken', message: 'Ese slug ya existe' },
    })
  })

  it('un error inesperado da 500 sin filtrar el detalle', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}) // el log es esperado
    const res = await app.request('/bug')
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({
      error: { code: 'internal_error', message: 'Ocurrió un error inesperado' },
    })
  })
})
