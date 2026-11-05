import { z } from 'zod'
import {
  AdminCategorySchema,
  AdminProductListSchema,
  AdminProductSchema,
  StatsSchema,
  type AdminProductsQuery,
  type CategoryInput,
  type ProductInput,
} from '../shared/admin-schema'
import { SettingsSchema, type Settings } from '../shared/catalog-schema'
import { ApiRequestError, markCatalogChanged } from './api'

// Cliente de /api/admin/*. Igual que apiGet pero con escritura (POST, PUT, PATCH, DELETE).
// El Worker responde { error: { code, message } }; acá se descarta ese texto técnico y se usa friendlyError.

type Params = Record<string, string | number | undefined>

async function request(path: string, init: RequestInit & { params?: Params }) {
  const { params, ...rest } = init
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params ?? {}))
    if (value !== undefined && value !== '') query.set(key, String(value))
  const qs = query.size > 0 ? `?${query}` : ''
  const res = await fetch(`/api/admin${path}${qs}`, {
    ...rest,
    headers: {
      Accept: 'application/json',
      ...(typeof rest.body === 'string' && {
        'Content-Type': 'application/json',
      }),
    },
  })
  if (!res.ok)
    throw new ApiRequestError(
      res.status,
      `${rest.method ?? 'GET'} /api/admin${path} respondió ${res.status}`,
    )
  // Cualquier escritura cambia lo que ve la tienda: a partir de ahora se pide sin el caché del navegador.
  if (rest.method && rest.method !== 'GET') markCatalogChanged()
  return res
}

async function get<T extends z.ZodType>(
  path: string,
  schema: T,
  params?: Params,
): Promise<z.output<T>> {
  return schema.parse(await (await request(path, { params })).json())
}

async function send<T extends z.ZodType>(
  method: 'POST' | 'PUT' | 'PATCH',
  path: string,
  body: unknown,
  schema: T,
): Promise<z.output<T>> {
  const res = await request(path, { method, body: JSON.stringify(body) })
  return schema.parse(await res.json())
}

const remove = (path: string) => request(path, { method: 'DELETE' })

/**
 * Mensaje en español simple para mostrarle a la dueña. Nunca devuelve el texto técnico del servidor.
 * `fallback` es lo que se dice cuando no hay una causa más clara ("No pudimos guardar el producto").
 */
export function friendlyError(error: unknown, fallback: string): string {
  // fetch lanza TypeError cuando no hay red o cuando Access venció la sesión y redirigió al login.
  if (!(error instanceof ApiRequestError))
    return `${fallback}. Revisá tu conexión y probá de nuevo. Si sigue igual, recargá la página.`
  switch (error.status) {
    case 401:
    case 403:
      return 'Tu sesión se venció. Recargá la página para volver a entrar.'
    case 404:
      return 'Eso ya no existe, quizás lo borraron. Recargá la lista.'
    case 400:
      return `${fallback}. Hay datos que no son válidos: revisá los campos marcados.`
    case 409:
      return `${fallback}. Ya existe algo con ese nombre o link.`
    case 413:
      return 'La foto pesa demasiado. Probá con otra más liviana.'
    case 415:
      return 'Esa foto no se puede usar. Probá con una JPG, PNG o WebP.'
    default:
      return `${fallback}. Algo falló de nuestro lado: probá de nuevo en un ratito.`
  }
}

export const adminMe = () => get('/me', z.object({ email: z.string() }))

// Categorías
export const adminCategories = () =>
  get('/categories', AdminCategorySchema.array())
export const createCategory = (input: CategoryInput) =>
  send('POST', '/categories', input, AdminCategorySchema)
export const updateCategory = (id: string, input: CategoryInput) =>
  send('PUT', `/categories/${id}`, input, AdminCategorySchema)
export const deleteCategory = async (id: string) => {
  const res = await remove(`/categories/${id}`)
  return z.object({ uncategorizedProducts: z.number() }).parse(await res.json())
}
export const reorderCategories = async (ids: string[]) => {
  await request('/categories/reorder', {
    method: 'PATCH',
    body: JSON.stringify(ids.map((id, i) => ({ id, sortOrder: i + 1 }))),
  })
}

// Productos
export const adminProducts = (query: Partial<AdminProductsQuery>) =>
  get('/products', AdminProductListSchema, query)
export const adminProduct = (id: string) =>
  get(`/products/${id}`, AdminProductSchema)
export const createProduct = (input: ProductInput) =>
  send('POST', '/products', input, AdminProductSchema)
export const updateProduct = (id: string, input: ProductInput) =>
  send('PUT', `/products/${id}`, input, AdminProductSchema)
export const patchProduct = (
  id: string,
  patch: { isVisible?: boolean; isFeatured?: boolean },
) => send('PATCH', `/products/${id}`, patch, AdminProductSchema)
export const duplicateProduct = (id: string) =>
  send('POST', `/products/${id}/duplicate`, {}, AdminProductSchema)
export const deleteProduct = (id: string) => remove(`/products/${id}`)

// Configuración
export const adminSettings = () => get('/settings', SettingsSchema)

// Resumen
export const adminStats = () => get('/stats', StatsSchema)
export const saveSettings = (input: Settings) =>
  send('PUT', '/settings', input, SettingsSchema)
