import type { Product } from '../shared/catalog-schema'
import { cartImageUrl, type CartItem } from './cart-item'

/**
 * Pone al día los ítems del carrito con los datos actuales del catálogo.
 * `fresh` tiene, por productId, el producto actual o null si ya no está visible (se saca del carrito).
 * Un ítem que no aparece en `fresh` (por ejemplo, falló el pedido) queda como estaba.
 * Conserva la cantidad (nunca menor al nuevo mínimo) y el detalle que escribió la clienta.
 */
export function applyFreshProducts(
  items: CartItem[],
  fresh: Map<string, Product | null>,
): { items: CartItem[]; removed: CartItem[] } {
  const kept: CartItem[] = []
  const removed: CartItem[] = []
  for (const item of items) {
    const product = fresh.get(item.productId)
    if (product === undefined) kept.push(item)
    else if (product === null) removed.push(item)
    else
      kept.push({
        ...item,
        slug: product.slug,
        name: product.name,
        unitPrice: product.price,
        priceFrom: product.priceFrom,
        minQuantity: product.minQuantity,
        quantity: Math.max(product.minQuantity, item.quantity),
        imageUrl: cartImageUrl(product),
      })
  }
  return { items: kept, removed }
}
