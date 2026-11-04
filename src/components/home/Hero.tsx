import type { Settings } from '../../shared/catalog-schema'
import {
  buildGeneralInquiryMessage,
  buildWhatsAppUrl,
} from '../../lib/whatsapp'
import { ButtonLink } from '../ui/Button'
import { HeartDoodle, RaysDoodle, SquiggleDoodle } from '../ui/icons'
import PostIt from '../ui/PostIt'
import Resaltador from '../ui/Resaltador'

// Título y subtítulo salen de settings; el Resaltador va sobre la última palabra del título.
export default function Hero({ settings }: { settings: Settings }) {
  const words = settings.heroTitle.split(' ')
  const last = words.pop()

  return (
    <section className="mx-auto max-w-page px-4 pt-10 pb-10 md:px-6 lg:px-8 lg:pt-16 lg:pb-16">
      <div className="grid items-center gap-12 lg:grid-cols-[1.6fr_1fr]">
        <div className="relative">
          <h1 className="font-display text-display-lg">
            {words.join(' ')} <Resaltador>{last}</Resaltador>
          </h1>
          <RaysDoodle className="absolute -top-8 right-4 size-10 rotate-12 text-tinta md:right-24" />
          <SquiggleDoodle className="mt-3 h-3 w-40 -rotate-2 text-tinta" />
          <p className="mt-6 max-w-xl text-body-lg text-grafito">
            {settings.heroSubtitle}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink to="#catalogo" variant="tinta">
              Ver catálogo
            </ButtonLink>
            <ButtonLink
              to={buildWhatsAppUrl(
                settings.whatsappNumber,
                buildGeneralInquiryMessage(settings.businessName),
              )}
              aria-label="Escribinos por WhatsApp (se abre en una pestaña nueva)"
              target="_blank"
              rel="noopener noreferrer"
              variant="contorno"
            >
              Escribinos por WhatsApp
            </ButtonLink>
          </div>
        </div>

        <div className="relative flex justify-center">
          <PostIt rotate={3} className="max-w-xs p-6 text-center">
            Ideas + Diseño + Impresión = Grandes proyectos
            <HeartDoodle className="ml-2 inline size-5 -rotate-12 stroke-tinta text-amarillo" />
          </PostIt>
        </div>
      </div>
    </section>
  )
}
