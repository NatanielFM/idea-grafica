import { beforeEach, describe, expect, it, vi } from 'vitest'

// Vitest corre en Node, que no tiene localStorage: se instala uno falso ANTES de importar el store.
const storage = vi.hoisted(() => {
  const data = new Map<string, string>()
  const fake = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
  vi.stubGlobal('localStorage', fake)
  return { data, ...fake }
})

import { MAX_DETAIL_LENGTH, type CartItem } from './cart-item'

// Import dinámico: tiene que ejecutarse después de instalar el localStorage falso.
const {
  CART_STORAGE_KEY,
  selectEstimatedTotal,
  selectHasUnpricedItems,
  selectItemCount,
  useCartStore,
} = await import('./cart-store')

const cards: Omit<CartItem, 'detail'> = {
  productId: 'p1',
  slug: 'tarjetas',
  name: 'Tarjetas',
  unitPrice: 600,
  priceFrom: false,
  minQuantity: 50,
  quantity: 50,
  imageUrl: '/img/tarjetas.webp',
}
const bags: Omit<CartItem, 'detail'> = {
  productId: 'p2',
  slug: 'bolsas',
  name: 'Bolsas',
  unitPrice: null,
  priceFrom: false,
  minQuantity: 1,
  quantity: 1,
  imageUrl: null,
}

const state = () => useCartStore.getState()
const quantityOf = (id: string) =>
  state().items.find((i) => i.productId === id)?.quantity

beforeEach(() => {
  state().clear()
  state().setCustomerName('')
  storage.data.clear()
})

describe('addItem', () => {
  it('agrega un ítem nuevo con detalle vacío', () => {
    state().addItem(cards)
    expect(state().items).toEqual([{ ...cards, detail: '' }])
  })

  it('si ya está, suma la cantidad en vez de duplicarlo', () => {
    state().addItem(cards)
    state().addItem({ ...cards, quantity: 25 + 50 })
    expect(state().items).toHaveLength(1)
    expect(quantityOf('p1')).toBe(50 + 75)
  })

  it('nunca agrega menos que el mínimo', () => {
    state().addItem({ ...cards, quantity: 3 })
    expect(quantityOf('p1')).toBe(50)
  })

  it('al sumar a uno existente conserva su detalle', () => {
    state().addItem(cards)
    state().updateDetail('p1', 'tonos pastel')
    state().addItem(cards)
    expect(state().items[0].detail).toBe('tonos pastel')
  })
})

describe('updateQuantity', () => {
  it('cambia la cantidad', () => {
    state().addItem(cards)
    state().updateQuantity('p1', 80)
    expect(quantityOf('p1')).toBe(80)
  })

  it('nunca baja de minQuantity', () => {
    state().addItem(cards)
    state().updateQuantity('p1', 10)
    expect(quantityOf('p1')).toBe(50)
    state().updateQuantity('p1', -5)
    expect(quantityOf('p1')).toBe(50)
    state().updateQuantity('p1', 0)
    expect(quantityOf('p1')).toBe(50)
  })

  it('ignora un producto que no está en el carrito', () => {
    state().addItem(cards)
    state().updateQuantity('nope', 99)
    expect(state().items).toEqual([{ ...cards, detail: '' }])
  })
})

describe('updateDetail', () => {
  it('guarda el detalle solo en ese ítem', () => {
    state().addItem(cards)
    state().addItem(bags)
    state().updateDetail('p1', 'con nombre Sofía')
    expect(state().items.map((i) => i.detail)).toEqual(['con nombre Sofía', ''])
  })

  it(`corta en ${MAX_DETAIL_LENGTH} caracteres`, () => {
    state().addItem(cards)
    state().updateDetail('p1', 'a'.repeat(MAX_DETAIL_LENGTH + 40))
    expect(state().items[0].detail).toHaveLength(MAX_DETAIL_LENGTH)
  })
})

describe('removeItem y clear', () => {
  it('removeItem saca solo ese ítem', () => {
    state().addItem(cards)
    state().addItem(bags)
    state().removeItem('p1')
    expect(state().items.map((i) => i.productId)).toEqual(['p2'])
  })

  it('restoreItem vuelve a poner el ítem quitado, con su detalle y en su lugar', () => {
    state().addItem(cards)
    state().addItem(bags)
    state().updateDetail('p1', 'tonos pastel')
    const removed = state().items[0]
    state().removeItem('p1')
    state().restoreItem(removed, 0)
    expect(state().items.map((i) => i.productId)).toEqual(['p1', 'p2'])
    expect(state().items[0].detail).toBe('tonos pastel')
  })

  it('restoreItem no duplica un ítem que ya está', () => {
    state().addItem(cards)
    state().restoreItem({ ...cards, detail: '' }, 0)
    expect(state().items).toHaveLength(1)
  })

  it('clear vacía los ítems pero conserva el nombre del cliente', () => {
    state().addItem(cards)
    state().setCustomerName('Ana')
    state().clear()
    expect(state().items).toEqual([])
    expect(state().customerName).toBe('Ana')
  })
})

describe('selectores', () => {
  it('carrito vacío', () => {
    expect(selectItemCount(state())).toBe(0)
    expect(selectEstimatedTotal(state())).toBe(0)
    expect(selectHasUnpricedItems(state())).toBe(false)
  })

  it('itemCount cuenta productos distintos, no unidades', () => {
    state().addItem(cards)
    state().addItem(bags)
    expect(selectItemCount(state())).toBe(2)
  })

  it('estimatedTotal suma solo los ítems con precio', () => {
    state().addItem(cards)
    state().addItem(bags)
    expect(selectEstimatedTotal(state())).toBe(600 * 50)
    state().updateQuantity('p1', 60)
    expect(selectEstimatedTotal(state())).toBe(600 * 60)
  })

  it('hasUnpricedItems detecta ítems sin precio', () => {
    state().addItem(cards)
    expect(selectHasUnpricedItems(state())).toBe(false)
    state().addItem(bags)
    expect(selectHasUnpricedItems(state())).toBe(true)
    state().removeItem('p2')
    expect(selectHasUnpricedItems(state())).toBe(false)
  })
})

describe('persistencia en localStorage', () => {
  const saved = () => JSON.parse(storage.data.get(CART_STORAGE_KEY)!)

  it('guarda ítems y nombre con número de versión', () => {
    state().addItem(cards)
    state().setCustomerName('Ana')
    expect(saved()).toEqual({
      state: { items: [{ ...cards, detail: '' }], customerName: 'Ana' },
      version: 1,
    })
  })

  it('al recargar recupera lo guardado', async () => {
    storage.data.set(
      CART_STORAGE_KEY,
      JSON.stringify({
        state: { items: [{ ...bags, detail: 'x' }], customerName: 'Beto' },
        version: 1,
      }),
    )
    await useCartStore.persist.rehydrate()
    expect(state().items).toEqual([{ ...bags, detail: 'x' }])
    expect(state().customerName).toBe('Beto')
  })

  it('datos rotos o de una versión vieja: arranca vacío sin romper', async () => {
    for (const raw of [
      '{"state":{"items":"basura"},"version":1}',
      '{"state":{"items":[{"productId":1}],"customerName":"x"},"version":1}',
      '{"state":{"cart":[1]},"version":0}',
    ]) {
      storage.data.set(CART_STORAGE_KEY, raw)
      await useCartStore.persist.rehydrate()
      expect(state().items).toEqual([])
    }
  })
})
