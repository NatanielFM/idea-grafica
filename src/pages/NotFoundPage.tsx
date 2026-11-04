import PageTitle from '../components/layout/PageTitle'
import { ButtonLink } from '../components/ui/Button'
import Resaltador from '../components/ui/Resaltador'
import { BombitaIcon, HeartDoodle } from '../components/ui/icons'

// Estado vacío de DESIGN.md: garabato grande + nota manuscrita + botón contorno.
export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-page flex-col items-center px-4 py-12 text-center md:px-6 lg:px-8 lg:py-24">
      <PageTitle title="Página no encontrada" />
      <meta name="robots" content="noindex" />
      <div className="relative">
        <BombitaIcon className="size-28 text-tinta" />
        <HeartDoodle className="absolute -right-6 bottom-2 size-7 rotate-12 stroke-tinta text-amarillo" />
      </div>
      <h1 className="mt-6 font-display text-display-sm">
        Esta página <Resaltador>no existe</Resaltador>
      </h1>
      <p className="mt-4 max-w-md font-mano text-[28px]/[1.2] font-bold">
        No encontramos eso, pero seguro lo podemos hacer
      </p>
      <ButtonLink to="/" variant="contorno" className="mt-8">
        Volver al inicio
      </ButtonLink>
    </div>
  )
}
