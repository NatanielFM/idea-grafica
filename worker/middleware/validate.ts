import type { z } from 'zod'
import { ApiError } from './errors'

// Valida los query params con un esquema Zod (como @Valid en un controller). Si no cumple: 400 con el formato de error.
export function parseQuery<T extends z.ZodType>(
  schema: T,
  query: Record<string, string>,
): z.output<T> {
  const result = schema.safeParse(query)
  if (result.success) return result.data
  const fields = [...new Set(result.error.issues.map((i) => i.path.join('.')))]
  throw new ApiError(
    400,
    'invalid_query',
    `Parámetros inválidos: ${fields.join(', ')}`,
  )
}
