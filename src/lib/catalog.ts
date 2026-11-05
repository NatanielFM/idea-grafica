import {
  MAX_PAGE_SIZE,
  MAX_QUERY_LENGTH,
  ProductListSchema,
  PublicCategorySchema,
  type PublicCategory,
} from '../shared/api-schema'
import {
  ProductSchema,
  SettingsSchema,
  type Product,
  type Settings,
} from '../shared/catalog-schema'
import { ApiRequestError, apiGet } from './api'

// Única puerta de acceso a los datos del catálogo. Desde la fase 3 salen de la API (D1), no de un JSON local;
// las firmas son las mismas de antes, así que las pantallas no se enteraron del cambio.

export type ProductFilters = {
  categorySlug?: string
  search?: string
  featured?: boolean
}

export const getSettings = (): Promise<Settings> =>
  apiGet('/settings', SettingsSchema)

export const getCategories = (): Promise<PublicCategory[]> =>
  apiGet('/categories', PublicCategorySchema.array())

/** Trae todas las páginas (de 100 en 100) para devolver la lista completa, como antes. */
export async function getProducts({
  categorySlug,
  search,
  featured,
}: ProductFilters = {}): Promise<Product[]> {
  const items: Product[] = []
  for (let page = 1; ; page++) {
    const body = await apiGet('/products', ProductListSchema, {
      category: categorySlug,
      q: search?.trim().slice(0, MAX_QUERY_LENGTH) || undefined,
      featured: featured ? '1' : undefined,
      page,
      limit: MAX_PAGE_SIZE,
    })
    items.push(...body.items)
    if (items.length >= body.total || body.items.length === 0) return items
  }
}

/** null si no existe o está oculto (la API responde 404). */
export async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    return await apiGet(`/products/${encodeURIComponent(slug)}`, ProductSchema)
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) return null
    throw error
  }
}

// Productos visibles que comparten al menos una categoría, sin el propio producto.
// shortcut: no hay endpoint de relacionados; se piden `limit + 1` por categoría del producto (suelen ser 1 o 2)
// y se juntan acá. Si hace falta algo más fino (por ejemplo, ordenar por afinidad), pasarlo al Worker.
export async function getRelatedProducts(
  product: Product,
  limit = 4,
): Promise<Product[]> {
  const categories = await getCategories()
  const slugs = categories
    .filter((c) => product.categoryIds.includes(c.id))
    .map((c) => c.slug)
  const lists = await Promise.all(
    slugs.map((category) =>
      apiGet('/products', ProductListSchema, { category, limit: limit + 1 }),
    ),
  )
  const unique = new Map(
    lists.flatMap((l) => l.items).map((p) => [p.id, p] as const),
  )
  unique.delete(product.id)
  return [...unique.values()].slice(0, limit)
}
