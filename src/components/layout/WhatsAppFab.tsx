import { WhatsAppIcon } from '../ui/icons'

// shortcut: solo visual; cuando exista el carrito abre WhatsApp y se oculta con el panel abierto (DESIGN.md).
export default function WhatsAppFab() {
  return (
    <button
      type="button"
      aria-label="Escribinos por WhatsApp"
      className="fixed right-4 bottom-4 z-20 grid size-14 cursor-pointer place-items-center rounded-pill border-[3px] border-amarillo bg-tinta text-blanco"
    >
      <WhatsAppIcon className="size-7" />
    </button>
  )
}
