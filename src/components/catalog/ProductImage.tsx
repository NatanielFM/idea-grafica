import { BombitaIcon } from '../ui/icons'
import type { ProductImage as Image } from '../../shared/catalog-schema'

type ProductImageProps = {
  image: Image | undefined
  /** Las imágenes que se ven al entrar cargan ya y con prioridad; el resto, al acercarse. */
  eager?: boolean
}

// Cuadrada (1:1) con fondo Amarillo Suave mientras carga. Sin foto, queda la bombita.
export default function ProductImage({ image, eager }: ProductImageProps) {
  return (
    <div className="grid aspect-square w-full place-items-center overflow-hidden rounded-media bg-amarillo-suave">
      {image ? (
        <img
          src={image.url}
          alt={image.alt}
          width={600}
          height={600}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          className="size-full object-cover"
        />
      ) : (
        <BombitaIcon className="size-1/3 text-tinta" />
      )}
    </div>
  )
}
