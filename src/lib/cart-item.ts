// Tipo del ítem del carrito y cuentas sobre una lista de ítems. Sin React ni Zustand: lo usan el store y el mensaje de WhatsApp.
export type CartItem = {
  productId: string
  slug: string
  name: string
  unitPrice: number | null
  priceFrom: boolean
  minQuantity: number
  quantity: number
  imageUrl: string | null
  /** Texto libre de personalización ("tonos pastel, con nombre Sofía"). */
  detail: string
}

export const MAX_DETAIL_LENGTH = 300

export const lineTotal = (item: CartItem): number | null =>
  item.unitPrice === null ? null : item.unitPrice * item.quantity

/** Suma solo los ítems con precio; los demás se avisan aparte ("+ productos a consultar"). */
export const sumPriced = (items: CartItem[]): number =>
  items.reduce((sum, item) => sum + (lineTotal(item) ?? 0), 0)

export const anyUnpriced = (items: CartItem[]): boolean =>
  items.some((item) => item.unitPrice === null)
