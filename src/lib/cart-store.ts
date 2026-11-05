import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { z } from 'zod'
import {
  anyUnpriced,
  CartItemSchema,
  MAX_DETAIL_LENGTH,
  sumPriced,
  type CartItem,
} from './cart-item'
import { applyFreshProducts } from './cart-refresh'
import type { Product } from '../shared/catalog-schema'

type CartState = {
  items: CartItem[]
  /** Se guarda para no pedirlo de nuevo en el próximo pedido. */
  customerName: string
  /** Si el producto ya está, suma la cantidad; si no, lo agrega (nunca por debajo de su minQuantity). */
  addItem: (item: Omit<CartItem, 'detail'>) => void
  updateQuantity: (productId: string, quantity: number) => void
  updateDetail: (productId: string, detail: string) => void
  removeItem: (productId: string) => void
  /** Deshacer de "quitar": vuelve a poner el ítem (con su detalle) en su posición. */
  restoreItem: (item: CartItem, index: number) => void
  clear: () => void
  /** Pone al día los ítems con el catálogo actual (null = ya no está visible). Devuelve los que sacó. */
  refreshItems: (fresh: Map<string, Product | null>) => CartItem[]
  setCustomerName: (name: string) => void
}

const PersistedSchema = z.object({
  items: z.array(CartItemSchema),
  customerName: z.string(),
})

const mapItem = (
  items: CartItem[],
  productId: string,
  change: (item: CartItem) => CartItem,
) => items.map((i) => (i.productId === productId ? change(i) : i))

export const CART_STORAGE_KEY = 'idea-grafica-cart'
// Si cambia la forma de lo guardado, se sube el número y `migrate` decide qué hacer con lo viejo.
export const CART_STORAGE_VERSION = 1

// Zustand = un "bean singleton" de React: un objeto único con estado y métodos al que cualquier componente se suscribe.
// persist() lo espeja en localStorage (del lado del navegador), así sobrevive a recargar la página.
export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      customerName: '',

      addItem: (item) =>
        set(({ items }) => {
          const quantity = Math.max(item.minQuantity, item.quantity)
          return items.some((i) => i.productId === item.productId)
            ? {
                items: mapItem(items, item.productId, (i) => ({
                  ...i,
                  quantity: i.quantity + quantity,
                })),
              }
            : { items: [...items, { ...item, quantity, detail: '' }] }
        }),

      updateQuantity: (productId, quantity) =>
        set(({ items }) => ({
          items: mapItem(items, productId, (i) => ({
            ...i,
            quantity: Math.max(i.minQuantity, Math.floor(quantity)),
          })),
        })),

      updateDetail: (productId, detail) =>
        set(({ items }) => ({
          items: mapItem(items, productId, (i) => ({
            ...i,
            detail: detail.slice(0, MAX_DETAIL_LENGTH),
          })),
        })),

      removeItem: (productId) =>
        set(({ items }) => ({
          items: items.filter((i) => i.productId !== productId),
        })),

      restoreItem: (item, index) =>
        set(({ items }) =>
          items.some((i) => i.productId === item.productId)
            ? {}
            : { items: items.toSpliced(index, 0, item) },
        ),

      clear: () => set({ items: [] }),

      refreshItems: (fresh) => {
        const { items, removed } = applyFreshProducts(get().items, fresh)
        set({ items })
        return removed
      },

      setCustomerName: (customerName) => set({ customerName }),
    }),
    {
      name: CART_STORAGE_KEY,
      version: CART_STORAGE_VERSION,
      // Explícito (el de por defecto usa window.localStorage) para poder probarlo con un localStorage falso.
      storage: createJSONStorage(() => localStorage),
      partialize: ({ items, customerName }) => ({ items, customerName }),
      // Versión desconocida o datos rotos: se arranca con el carrito vacío en vez de romper la página.
      migrate: () => ({ items: [], customerName: '' }),
      merge: (persisted, current) => {
        const parsed = PersistedSchema.safeParse(persisted)
        return parsed.success ? { ...current, ...parsed.data } : current
      },
    },
  ),
)

// Selectores: se usan así, useCartStore(selectItemCount), y el componente solo se re-dibuja si ese valor cambia.
/** Cantidad de productos distintos (lo que muestra el contador del header), no de unidades. */
export const selectItemCount = (s: CartState) => s.items.length
/** Solo suma los ítems con precio. Es una estimación: los precios finales se confirman por WhatsApp. */
export const selectEstimatedTotal = (s: CartState) => sumPriced(s.items)
export const selectHasUnpricedItems = (s: CartState) => anyUnpriced(s.items)
