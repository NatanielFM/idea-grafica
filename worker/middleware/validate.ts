import type { HonoRequest } from 'hono'
import type { z } from 'zod'
import { ApiError } from './errors'

function check<T extends z.ZodType>(
  schema: T,
  data: unknown,
  code: string,
  label: string,
): z.output<T> {
  const result = schema.safeParse(data)
  if (result.success) return result.data
  const fields = [
    ...new Set(result.error.issues.map((i) => i.path.join('.') || 'cuerpo')),
  ]
  throw new ApiError(400, code, `${label}: ${fields.join(', ')}`)
}

// Valida los query params con un esquema Zod (como @Valid en un controller). Si no cumple: 400 con el formato de error.
export const parseQuery = <T extends z.ZodType>(
  schema: T,
  query: Record<string, string>,
) => check(schema, query, 'invalid_query', 'Parámetros inválidos')

// Lo mismo para el cuerpo JSON (como @Valid @RequestBody). Un JSON mal formado también es 400.
export async function parseBody<T extends z.ZodType>(
  schema: T,
  req: HonoRequest,
) {
  const data = await req.json().catch(() => {
    throw new ApiError(400, 'invalid_body', 'El cuerpo no es un JSON válido')
  })
  return check(schema, data, 'invalid_body', 'Datos inválidos')
}
