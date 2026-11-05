import type { DndContextProps } from '@dnd-kit/core'

// Textos de dnd-kit en español: lo que lee el lector de pantalla al agarrar, mover y soltar con el teclado.
// Cada elemento ordenable pasa su nombre en `data: { label }`.
export const dndAccessibility: DndContextProps['accessibility'] = {
  announcements: {
    onDragStart: ({ active }) => `Levantaste ${active.data.current?.label}.`,
    onDragOver: ({ active, over }) =>
      over
        ? `${active.data.current?.label} está sobre ${over.data.current?.label}.`
        : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `Soltaste ${active.data.current?.label} en el lugar de ${over.data.current?.label}.`
        : `Soltaste ${active.data.current?.label} sin moverla.`,
    onDragCancel: ({ active }) =>
      `Cancelaste: ${active.data.current?.label} no se movió.`,
  },
  screenReaderInstructions: {
    draggable:
      'Para mover, apretá Espacio, usá las flechas y soltá con Espacio. Escape cancela.',
  },
}
