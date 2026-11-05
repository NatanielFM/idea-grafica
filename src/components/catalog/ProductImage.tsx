import { BombitaIcon } from '../ui/icons'
import type { ProductImage as Image } from '../../shared/catalog-schema'

type ProductImageProps = {
  image: Image | undefined
  /** Las imágenes que se ven al entrar cargan ya y con prioridad; el resto, al acercarse. */
  eager?: boolean
  /** En las tarjetas alcanza la miniatura de 600 px (si la foto la tiene): pesa mucho menos. */
  thumb?: boolean
}

// Cuadrada (1:1) con fondo Amarillo Suave mientras carga. Sin foto, queda la bombita.
export default function ProductImage({
  image,
  eager,
  thumb,
}: ProductImageProps) {
  return (
    <div className="grid aspect-square w-full place-items-center overflow-hidden rounded-media bg-amarillo-suave">
      {image ? (
        <img
          src={(thumb && image.thumbUrl) || image.url}
          alt={image.alt}
          width={600}
          height={600}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          // Zoom suave al pasar el mouse por la tarjeta (group está en ProductCard)
          className="size-full object-cover transition-[scale] duration-300 ease-out group-hover:scale-105"
        />
      ) : (
        <BombitaIcon className="size-1/3 text-tinta" />
      )}
    </div>
  )
}
