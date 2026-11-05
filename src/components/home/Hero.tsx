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
    // Banda Amarillo Suave (DESIGN.md, Hero): separa la bienvenida de los productos. De lado a lado en celular, tarjeta redondeada en escritorio.
    <section className="mx-auto max-w-page lg:px-8 lg:pt-8">
      <div className="grid items-center gap-12 bg-amarillo-suave px-4 py-12 md:px-6 lg:grid-cols-[1.6fr_1fr] lg:rounded-section lg:px-16 lg:py-20">
        <div className="relative">
          {/* El título no se desvanece (es lo primero que se ve y cuenta para el LCP): lo anima el resaltador */}
          <h1 className="font-display text-display-lg">
            {words.join(' ')} <Resaltador>{last}</Resaltador>
          </h1>
          <RaysDoodle className="absolute -top-8 right-4 size-10 rotate-12 text-tinta md:right-24" />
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

        <div className="relative flex justify-center">
          <PostIt
            rotate={3}
            className="max-w-xs p-6 text-center motion-safe:animate-pegar"
          >
            Ideas + Diseño + Impresión = Grandes proyectos
            <HeartDoodle className="ml-2 inline size-5 -rotate-12 stroke-tinta text-amarillo" />
          </PostIt>
        </div>
      </div>
    </section>
  )
}
