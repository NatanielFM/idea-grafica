import { useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '../../lib/cn'
import type { ProductImage as Image } from '../../shared/catalog-schema'
import ProductImageView from './ProductImage'

// Carrusel nativo con scroll-snap: en el celular se desliza con el dedo, sin librerías.
// Las miniaturas y las flechas del teclado mueven el mismo scroll. Con una sola imagen no hay miniaturas.
export default function ProductGallery({ images }: { images: Image[] }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)

  const goTo = (next: number) => {
    const track = trackRef.current
    if (!track) return
    const clamped = Math.max(0, Math.min(images.length - 1, next))
    track.scrollTo({ left: clamped * track.clientWidth })
    setIndex(clamped)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') goTo(index + 1)
    else if (event.key === 'ArrowLeft') goTo(index - 1)
    else return
    event.preventDefault()
  }

  if (images.length < 2) {
    return <ProductImageView image={images[0]} eager />
  }

  return (
    <div>
      <div
        ref={trackRef}
        role="group"
        aria-roledescription="carrusel"
        aria-label="Fotos del producto"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onScroll={(event) => {
          const track = event.currentTarget
          setIndex(Math.round(track.scrollLeft / track.clientWidth))
        }}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-media motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((image, i) => (
          <div key={image.url} className="w-full shrink-0 snap-center">
            <ProductImageView image={image} eager={i === 0} />
          </div>
        ))}
      </div>

      <ul className="mt-3 flex gap-2">
        {images.map((image, i) => (
          <li key={image.url}>
            <button
              type="button"
              aria-label={`Ver foto ${i + 1} de ${images.length}`}
              aria-current={i === index}
              onClick={() => goTo(i)}
              className={cn(
                'size-16 cursor-pointer overflow-hidden rounded-media border-[1.5px] bg-amarillo-suave',
                i === index ? 'border-tinta' : 'border-transparent opacity-70',
              )}
            >
              {/* Se ve a 64 px: la miniatura de 600 px y no la foto grande, que ya baja el carrusel. */}
              <img
                src={image.thumbUrl || image.url}
                alt=""
                width={64}
                height={64}
                className="size-full object-cover"
                loading="lazy"
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
