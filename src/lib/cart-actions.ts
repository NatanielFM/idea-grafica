import type { Product } from '../shared/catalog-schema'
import { toCartItem } from './cart-item'
import { useCartStore } from './cart-store'
import { useUiStore } from './ui-store'

/** Agrega al carrito y avisa (toast + rebote del contador). Lo usan la tarjeta y la página de producto. */
export function addProductToCart(product: Product, quantity: number) {
  useCartStore.getState().addItem(toCartItem(product, quantity))
  useUiStore.getState().notifyAdded()
}
