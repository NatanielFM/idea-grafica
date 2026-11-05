import type { ErrorHandler } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { ContentfulStatusCode } from 'hono/utils/http-status'

// Error de negocio con código propio. Se tira desde cualquier ruta y lo convierte errorHandler.
export class ApiError extends Error {
  status: ContentfulStatusCode
  code: string
  constructor(status: ContentfulStatusCode, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

const body = (code: string, message: string) => ({ error: { code, message } })

// Manejador central (como un @RestControllerAdvice): toda respuesta de error sale con el mismo formato.
export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof ApiError)
    return c.json(body(err.code, err.message), err.status)
  // Los que tira Hono mismo (por ejemplo, un JSON mal formado).
  if (err instanceof HTTPException)
    return c.json(body('http_error', err.message), err.status)
  console.error(err)
  return c.json(body('internal_error', 'Ocurrió un error inesperado'), 500)
}
