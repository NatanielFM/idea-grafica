import type { Settings } from '../../shared/catalog-schema'
import {
  buildGeneralInquiryMessage,
  buildWhatsAppUrl,
} from '../../lib/whatsapp'
import { ButtonLink } from '../ui/Button'
import { HeartDoodle, RaysDoodle, SquiggleDoodle } from '../ui/icons'
import Polaroid from '../ui/Polaroid'
import PostIt from '../ui/PostIt'
import Resaltador from '../ui/Resaltador'

// Título y subtítulo salen de settings; el Resaltador va sobre la última palabra del título.
export default function Hero({ settings }: { settings: Settings }) {
  const words = settings.heroTitle.split(' ')
  const last = words.pop()

  return (
    // Banda Amarillo Suave de lado a lado, como "Cómo pedir": separa la bienvenida de los productos.
    // overflow-x-clip: un garabato que asome por el borde no agrega scroll horizontal.
    <section className="overflow-x-clip bg-amarillo-suave">
      <div className="mx-auto grid max-w-page items-center gap-12 px-4 py-12 md:px-6 lg:grid-cols-[1.6fr_1fr] lg:px-8 lg:py-20">
        <div className="relative">
          {/* El título no se desvanece (es lo primero que se ve y cuenta para el LCP): lo anima el resaltador */}
          <h1 className="font-display text-display-lg">
            {words.join(' ')}{' '}
            <Resaltador>
              {last}
              {/* Dentro de la palabra resaltada y medido en em: los rayitos la siguen en cualquier ancho y largo de título */}
              <RaysDoodle className="absolute top-0 -right-[0.45em] size-[0.38em] rotate-12 text-tinta" />
            </Resaltador>
          </h1>
          <SquiggleDoodle className="mt-3 h-3 w-40 -rotate-2 text-tinta [stroke-dasharray:1] motion-safe:animate-trazar" />
          <p className="mt-6 max-w-xl text-body-lg text-grafito motion-safe:animate-aparecer motion-safe:[animation-delay:150ms]">
            {settings.heroSubtitle}
          </p>
          <div className="mt-8 flex flex-col gap-3 motion-safe:animate-aparecer motion-safe:[animation-delay:250ms] sm:flex-row">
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

        <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-start sm:justify-center lg:flex-col lg:items-center">
          <PostIt
            rotate={3}
            className="max-w-xs p-6 text-center motion-safe:animate-pegar"
          >
            Ideas + Diseño + Impresión = Grandes proyectos
            <HeartDoodle className="ml-2 inline size-5 -rotate-12 stroke-tinta text-amarillo" />
          </PostIt>
          <Polaroid
            photo={settings.heroPhoto}
            className="max-w-60 motion-safe:animate-pegar motion-safe:[animation-delay:500ms] lg:max-w-72"
          />
        </div>
      </div>
    </section>
  )
}
