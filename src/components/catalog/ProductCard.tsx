import { trackEvent } from '../../lib/events'
import { Link } from 'react-router'
import { addProductToCart } from '../../lib/cart-actions'
import type { Product } from '../../shared/catalog-schema'
import Badge from '../ui/Badge'
import { useProductInquiryUrl } from '../../lib/use-whatsapp'
import Button, { ButtonLink } from '../ui/Button'
import { WhatsAppIcon } from '../ui/icons'
import Price from './Price'
import ProductImage from './ProductImage'

export default function ProductCard({
  product,
  eager,
}: {
  product: Product
  eager?: boolean
}) {
  const inquiryUrl = useProductInquiryUrl(product, product.minQuantity)
  return (
    // isolate: el z-10 de los botones queda dentro de la tarjeta y no tapa los chips pegajosos del catálogo
    <article className="group relative isolate flex h-full flex-col rounded-card border-[1.5px] border-tinta bg-blanco p-3 transition-[box-shadow,translate] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-sello has-[a[data-card-link]:focus-visible]:outline-3 has-[a[data-card-link]:focus-visible]:outline-offset-2 has-[a[data-card-link]:focus-visible]:outline-amarillo has-[a[data-card-link]:focus-visible]:shadow-[var(--focus-ring)] lg:p-4">
      <div className="relative">
        <ProductImage image={product.images[0]} eager={eager} thumb />
        {product.isFeatured && (
          <Badge className="absolute top-2 left-2">Destacado</Badge>
        )}
      </div>

      <h3 className="mt-3 text-product font-bold">
        {/* Link "estirado": el ::after cubre toda la tarjeta; los botones van por encima (z-10) */}
        <Link
          to={`/producto/${product.slug}`}
          data-card-link
          className="line-clamp-2 after:absolute after:inset-0 after:content-['']"
        >
          {product.name}
        </Link>
      </h3>
      <p className="mt-1 line-clamp-2 text-small text-grafito">
        {product.shortDescription}
      </p>

      <div className="mt-auto pt-3">
        <Price product={product} />
        {product.minQuantity > 1 && (
          <p className="mt-0.5 text-caption text-lapiz">
            Mínimo {product.minQuantity} unidades
          </p>
        )}
        <div className="relative z-10 mt-3 flex gap-2">
          <Button
            variant="amarillo"
            className="min-w-0 flex-1 px-2"
            aria-label={`Agregar ${product.name} al carrito`}
            onClick={() => addProductToCart(product, product.minQuantity)}
          >
            Agregar
          </Button>
          {/* De contorno: Agregar es el único botón relleno de la tarjeta */}
          <ButtonLink
            to={inquiryUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="contorno"
            size="icon"
            icon={<WhatsAppIcon />}
            onClick={() => trackEvent('inquiry', [product.id])}
            aria-label={`Consultar por WhatsApp sobre ${product.name} (se abre en una pestaña nueva)`}
          />
        </div>
      </div>
    </article>
  )
}
