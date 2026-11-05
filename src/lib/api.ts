import type { z } from 'zod'

// Cliente HTTP mínimo de la API (como un RestTemplate): pide, comprueba el status y valida la respuesta con Zod.
// Las rutas son relativas (/api/...): el Worker sirve la API y la app desde el mismo dominio, no hace falta CORS.

export class ApiRequestError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Params = Record<string, string | number | undefined>

// Las respuestas públicas se guardan 60 s en el navegador (Cache-Control). Después de editar desde el panel,
// la tienda tiene que mostrar el cambio ya: desde ese momento los pedidos saltean ese caché.
let catalogChanged = false
export const markCatalogChanged = () => {
  catalogChanged = true
}

export async function apiGet<T extends z.ZodType>(
  path: string,
  schema: T,
  params: Params = {},
): Promise<z.output<T>> {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params))
    if (value !== undefined) query.set(key, String(value))
  const qs = query.size > 0 ? `?${query}` : ''

  const res = await fetch(`/api${path}${qs}`, {
    headers: { Accept: 'application/json' },
    cache: catalogChanged ? 'reload' : 'default',
  })
  if (!res.ok)
    throw new ApiRequestError(
      res.status,
      `GET /api${path} respondió ${res.status}`,
    )
  // Si el servidor y el frontend se desfasan, falla acá con un error claro y no en medio de una pantalla.
  return schema.parse(await res.json())
}
