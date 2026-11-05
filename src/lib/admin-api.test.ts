import { describe, expect, it } from 'vitest'
import { friendlyError } from './admin-api'
import { ApiRequestError } from './api'

const msg = (status: number) =>
  friendlyError(
    new ApiRequestError(status, 'GET /api/admin/x respondió'),
    'No pudimos guardar',
  )

describe('friendlyError', () => {
  it('nunca muestra el texto técnico', () => {
    for (const status of [400, 401, 403, 404, 409, 413, 415, 500, 503])
      expect(msg(status)).not.toMatch(/api|respondió|\/admin|HTTP|\d{3}/i)
  })

  it('traduce cada causa a algo que se puede hacer', () => {
    expect(msg(401)).toContain('Recargá')
    expect(msg(404)).toContain('ya no existe')
    expect(msg(413)).toContain('pesa demasiado')
    expect(msg(415)).toContain('JPG, PNG o WebP')
    expect(msg(500)).toContain('No pudimos guardar')
  })

  it('sin respuesta (sin red o sesión vencida) pide revisar la conexión', () => {
    expect(
      friendlyError(new TypeError('Failed to fetch'), 'No pudimos guardar'),
    ).toContain('conexión')
  })
})
