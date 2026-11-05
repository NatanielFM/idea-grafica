import { QueryClient, queryOptions } from '@tanstack/react-query'
import type { Product } from '../shared/catalog-schema'
import {
  getCategories,
  getProductBySlug,
  getProducts,
  getRelatedProducts,
  getSettings,
  type ProductFilters,
} from './catalog'

// Todo lo de TanStack Query en un solo lugar: claves, consultas y el cliente.
// Una "clave" identifica un dato en el caché (como la clave de un @Cacheable de Spring): misma clave = mismo dato, un solo pedido.

export const queryKeys = {
  settings: () => ['settings'] as const,
  categories: () => ['categories'] as const,
  products: (filters: ProductFilters) => ['products', filters] as const,
  product: (slug: string) => ['product', slug] as const,
  related: (slug: string) => ['related', slug] as const,
}

export const STALE_TIME = 5 * 60 * 1000 // 5 minutos sin volver a pedir lo mismo

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: STALE_TIME, retry: 1 } },
})

export const settingsQuery = queryOptions({
  queryKey: queryKeys.settings(),
  queryFn: getSettings,
})

export const categoriesQuery = queryOptions({
  queryKey: queryKeys.categories(),
  queryFn: getCategories,
})

export const productsQuery = (filters: ProductFilters = {}) => {
  // Sin búsqueda ("" o solo espacios) es la misma consulta que sin el campo: comparten caché.
  const normalized = { ...filters, search: filters.search?.trim() || undefined }
  return queryOptions({
    queryKey: queryKeys.products(normalized),
    queryFn: () => getProducts(normalized),
  })
}

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: queryKeys.product(slug),
    queryFn: () => getProductBySlug(slug),
  })

export const relatedQuery = (product: Product) =>
  queryOptions({
    queryKey: queryKeys.related(product.slug),
    queryFn: () => getRelatedProducts(product),
  })
