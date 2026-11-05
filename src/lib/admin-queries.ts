import { queryOptions, type QueryClient } from '@tanstack/react-query'
import { create } from 'zustand'
import type { AdminProductsQuery } from '../shared/admin-schema'
import {
  adminCategories,
  adminMe,
  adminProduct,
  adminProducts,
  adminSettings,
  adminStats,
} from './admin-api'
import { queryClient } from './queries'

// Claves del panel: empiezan con 'admin' para no pisar las de la tienda (['categories'], ['products']...).
export const adminKeys = {
  me: ['admin', 'me'] as const,
  categories: ['admin', 'categories'] as const,
  products: (query: Partial<AdminProductsQuery>) =>
    ['admin', 'products', query] as const,
  product: (id: string) => ['admin', 'product', id] as const,
  settings: ['admin', 'settings'] as const,
  stats: ['admin', 'stats'] as const,
}

// Los datos del panel siempre se piden frescos: es quien edita, no puede ver una lista de hace 5 minutos.
const fresh = { staleTime: 0 }

export const meQuery = queryOptions({
  queryKey: adminKeys.me,
  queryFn: adminMe,
  staleTime: Infinity,
})
export const adminCategoriesQuery = queryOptions({
  queryKey: adminKeys.categories,
  queryFn: adminCategories,
  ...fresh,
})
export const adminProductsQuery = (query: Partial<AdminProductsQuery>) =>
  queryOptions({
    queryKey: adminKeys.products(query),
    queryFn: () => adminProducts(query),
    ...fresh,
  })
export const adminProductQuery = (id: string) =>
  queryOptions({
    queryKey: adminKeys.product(id),
    queryFn: () => adminProduct(id),
    ...fresh,
  })
export const adminStatsQuery = queryOptions({
  queryKey: adminKeys.stats,
  queryFn: adminStats,
  ...fresh,
})
export const adminSettingsQuery = queryOptions({
  queryKey: adminKeys.settings,
  queryFn: adminSettings,
  ...fresh,
})

/**
 * Después de cada cambio: la tienda (['categories'], ['products'], ['product'], ['related'], ['settings'])
 * y las listas del panel vuelven a pedir sus datos. Es como invalidar los @CacheEvict de varias cachés.
 */
export function invalidateCatalog(client: QueryClient = queryClient) {
  return Promise.all(
    ['categories', 'products', 'product', 'related', 'settings', 'admin'].map(
      (key) => client.invalidateQueries({ queryKey: [key] }),
    ),
  )
}

// Avisos de éxito y de error (DESIGN.md: Aviso/Toast). Un solo aviso a la vez, el último pisa al anterior.
type Notice = { id: number; kind: 'ok' | 'error'; text: string }
type NoticeState = {
  notice: Notice | null
  ok: (text: string) => void
  error: (text: string) => void
  dismiss: () => void
}
let nextId = 1
export const useNotices = create<NoticeState>()((set) => ({
  notice: null,
  ok: (text) => set({ notice: { id: nextId++, kind: 'ok', text } }),
  error: (text) => set({ notice: { id: nextId++, kind: 'error', text } }),
  dismiss: () => set({ notice: null }),
}))
