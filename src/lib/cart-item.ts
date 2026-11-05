import { z } from 'zod'
import type { Product } from '../shared/catalog-schema'

// Tipo del ítem del carrito y cuentas sobre una lista de ítems. Sin React ni Zustand: lo usan el store y el mensaje de WhatsApp.
export const MAX_DETAIL_LENGTH = 300

// Zod valida lo que vuelve de localStorage (el usuario o una versión vieja de la app pudieron dejar cualquier cosa).
export const CartItemSchema = z.object({
  productId: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  unitPrice: z.number().int().nonnegative().nullable(),
  priceFrom: z.boolean(),
  minQuantity: z.number().int().min(1),
  quantity: z.number().int().min(1),
  imageUrl: z.string().nullable(),
  /** Texto libre de personalización ("tonos pastel, con nombre Sofía"). */
  detail: z.string().max(MAX_DETAIL_LENGTH),
})

export type CartItem = z.infer<typeof CartItemSchema>

/** Del producto del catálogo al ítem del carrito (la cantidad nunca baja de minQuantity). */
export const toCartItem = (
  product: Product,
  quantity: number,
): Omit<CartItem, 'detail'> => ({
  productId: product.id,
  slug: product.slug,
  name: product.name,
  unitPrice: product.price,
  priceFrom: product.priceFrom,
  minQuantity: product.minQuantity,
  quantity: Math.max(product.minQuantity, quantity),
  imageUrl: cartImageUrl(product),
})

// La foto del carrito se ve a 64 px: alcanza la miniatura de 600 px (las fotos viejas pueden no tenerla).
export const cartImageUrl = ({ images: [first] }: Product) =>
  first ? (first.thumbUrl ?? first.url) : null

export const lineTotal = (item: CartItem): number | null =>
  item.unitPrice === null ? null : item.unitPrice * item.quantity

/** Suma solo los ítems con precio; los demás se avisan aparte ("+ productos a consultar"). */
export const sumPriced = (items: CartItem[]): number =>
  items.reduce((sum, item) => sum + (lineTotal(item) ?? 0), 0)

export const anyUnpriced = (items: CartItem[]): boolean =>
  items.some((item) => item.unitPrice === null)
