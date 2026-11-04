import { Link } from 'react-router'
import { addProductToCart } from '../../lib/cart-actions'
import type { Product } from '../../shared/catalog-schema'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import { WhatsAppIcon } from '../ui/icons'
import Price from './Price'
import ProductImage from './ProductImage'

export default function ProductCard({ product }: { product: Product }) {
  return (
    <article className="relative flex h-full flex-col rounded-card border-[1.5px] border-tinta bg-blanco p-3 transition-[box-shadow,translate] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-sello has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-amarillo has-[a:focus-visible]:shadow-[var(--focus-ring)] lg:p-4">
      <div className="relative">
        <ProductImage image={product.images[0]} />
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
          <Button
            variant="contorno"
            size="icon"
            icon={<WhatsAppIcon />}
            aria-label={`Consultar por WhatsApp: ${product.name}`}
          />
        </div>
      </div>
    </article>
  )
}
