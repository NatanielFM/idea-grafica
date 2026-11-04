import { useUiStore } from '../../lib/ui-store'
import { useGeneralInquiryUrl } from '../../lib/use-whatsapp'
import { WhatsAppIcon } from '../ui/icons'

// Se oculta con el panel del carrito abierto (DESIGN.md). Es un link (no un botón): abre wa.me en una pestaña nueva.
export default function WhatsAppFab() {
  const cartOpen = useUiStore((s) => s.cartOpen)
  const href = useGeneralInquiryUrl()
  if (cartOpen) return null
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
      className="fixed right-4 bottom-4 z-20 grid size-14 cursor-pointer place-items-center rounded-pill border-[3px] border-amarillo bg-tinta text-blanco"
    >
      <WhatsAppIcon className="size-7" />
    </a>
  )
}
