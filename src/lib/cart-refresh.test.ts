import { describe, expect, it } from 'vitest'
import { applyFreshProducts } from './cart-refresh'
import type { CartItem } from './cart-item'
import type { Product } from '../shared/catalog-schema'

const item = (id: string, extra: Partial<CartItem> = {}): CartItem => ({
  productId: id,
  slug: id,
  name: `Viejo ${id}`,
  unitPrice: 1000,
  priceFrom: false,
  minQuantity: 1,
  quantity: 3,
  imageUrl: null,
  detail: 'con nombre Sofía',
  ...extra,
})

const product = (id: string, extra: Partial<Product> = {}): Product => ({
  id,
  name: `Nuevo ${id}`,
  slug: id,
  shortDescription: '',
  description: '',
  price: 1500,
  priceFrom: true,
  minQuantity: 1,
  categoryIds: [],
  images: [{ url: '/a.svg', alt: 'a', sortOrder: 1 }],
  isFeatured: false,
  isVisible: true,
  sortOrder: 1,
  ...extra,
})

describe('applyFreshProducts', () => {
  it('actualiza nombre, precio e imagen y conserva cantidad y detalle', () => {
    const { items, removed } = applyFreshProducts(
      [item('a')],
      new Map([['a', product('a')]]),
    )
    expect(removed).toEqual([])
    expect(items).toEqual([
      item('a', {
        name: 'Nuevo a',
        unitPrice: 1500,
        priceFrom: true,
        imageUrl: '/a.svg',
      }),
    ])
  })

  it('un producto que ya no está visible (null) se saca y se devuelve', () => {
    const { items, removed } = applyFreshProducts(
      [item('a'), item('b')],
      new Map([['a', null]]),
    )
    expect(items.map((i) => i.productId)).toEqual(['b'])
    expect(removed.map((i) => i.productId)).toEqual(['a'])
  })

  it('un ítem que no vino en la respuesta queda como estaba', () => {
    const original = item('a')
    expect(applyFreshProducts([original], new Map()).items).toEqual([original])
  })

  it('si sube la cantidad mínima, la cantidad la acompaña', () => {
    const { items } = applyFreshProducts(
      [item('a', { quantity: 5 })],
      new Map([['a', product('a', { minQuantity: 10 })]]),
    )
    expect(items[0]).toMatchObject({ minQuantity: 10, quantity: 10 })
  })
})
