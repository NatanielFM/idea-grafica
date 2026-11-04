import { create } from 'zustand'

// Estado de la interfaz (no se guarda): si el panel del carrito está abierto y el aviso "Agregado al carrito".
type UiState = {
  cartOpen: boolean
  /** Sube con cada "Agregar", aunque el producto ya estuviera: hace que el contador del header rebote. */
  addedCount: number
  toastVisible: boolean
  /** Segunda línea del aviso: qué se agregó y cuántas unidades. */
  toastDetail: string
  openCart: () => void
  closeCart: () => void
  notifyAdded: (detail: string) => void
  dismissToast: () => void
}

export const useUiStore = create<UiState>()((set) => ({
  cartOpen: false,
  addedCount: 0,
  toastVisible: false,
  toastDetail: '',
  openCart: () => set({ cartOpen: true, toastVisible: false }),
  closeCart: () => set({ cartOpen: false }),
  notifyAdded: (toastDetail) =>
    set(({ addedCount }) => ({
      addedCount: addedCount + 1,
      toastVisible: true,
      toastDetail,
    })),
  dismissToast: () => set({ toastVisible: false }),
}))
