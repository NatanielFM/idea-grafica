import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'
import type { HeroPhoto } from '../../shared/catalog-schema'
import { BombitaIcon } from './icons'

type PolaroidProps = HTMLAttributes<HTMLElement> & {
  /** Sin foto, el marco muestra la bombita del logo. */
  photo: HeroPhoto | undefined
  /** Grados, entre -3 y 3 (como el PostIt). */
  rotate?: number
}

// Foto revelada pegada en el escritorio: marco Blanco con el borde de abajo más ancho, sombra de post-it.
export default function Polaroid({
  photo,
  rotate = -2,
  className,
  style,
  ...props
}: PolaroidProps) {
  const deg = Math.max(-3, Math.min(3, rotate))
  return (
    <figure
      className={cn(
        'w-full rounded-postit bg-blanco p-3 pb-10 shadow-postit',
        className,
      )}
      style={{ rotate: `${deg}deg`, ...style }}
      {...props}
    >
      <div className="grid aspect-square place-items-center overflow-hidden bg-amarillo-suave">
        {photo ? (
          <img
            src={photo.url}
            srcSet={`${photo.thumbUrl} 600w, ${photo.url} 1600w`}
            // El marco mide como mucho 288px: alcanza la miniatura de 600, salvo en pantallas de 3x
            sizes="288px"
            alt={photo.alt}
            width={600}
            height={600}
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <BombitaIcon className="size-1/3 text-tinta" />
        )}
      </div>
    </figure>
  )
}
