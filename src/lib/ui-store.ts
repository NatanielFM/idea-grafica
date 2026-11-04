import { create } from 'zustand'

// Estado de la interfaz (no se guarda): si el panel del carrito está abierto y el aviso "Agregado al carrito".
type UiState = {
  cartOpen: boolean
  /** Sube con cada "Agregar", aunque el producto ya estuviera: hace que el contador del header rebote. */
  addedCount: number
  toastVisible: boolean
  openCart: () => void
  closeCart: () => void
  notifyAdded: () => void
  dismissToast: () => void
}

export const useUiStore = create<UiState>()((set) => ({
  cartOpen: false,
  addedCount: 0,
  toastVisible: false,
  openCart: () => set({ cartOpen: true, toastVisible: false }),
  closeCart: () => set({ cartOpen: false }),
  notifyAdded: () =>
    set(({ addedCount }) => ({
      addedCount: addedCount + 1,
      toastVisible: true,
    })),
  dismissToast: () => set({ toastVisible: false }),
}))
