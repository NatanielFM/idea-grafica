import { useErrorInquiryUrl } from '../../lib/use-whatsapp'
import EmptyState from '../catalog/EmptyState'
import Button, { ButtonLink } from '../ui/Button'
import { WhatsAppIcon } from '../ui/icons'

// Estado de error de DESIGN.md (mismo molde que el estado vacío): qué pasó, Reintentar y una salida por WhatsApp.
export default function ErrorState({ onRetry }: { onRetry: () => void }) {
  const whatsappUrl = useErrorInquiryUrl()
  return (
    <div role="alert">
      <EmptyState message="Uy, no pudimos cargar esto. Probá de nuevo en un ratito">
        <Button variant="tinta" onClick={onRetry}>
          Reintentar
        </Button>
        {whatsappUrl && (
          <ButtonLink
            variant="contorno"
            icon={<WhatsAppIcon />}
            to={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Consultar por WhatsApp
          </ButtonLink>
        )}
      </EmptyState>
    </div>
  )
}
