import { cn } from '../../lib/cn'
import { formatPrice } from '../../lib/format-price'
import type { Product } from '../../shared/catalog-schema'

type PriceProps = {
  product: Pick<Product, 'price' | 'priceFrom'>
  /** 'lg' = página de producto (24px). */
  size?: 'default' | 'lg'
}

// Las tres formas de DESIGN.md: "$ 12.000", "Desde $ 8.500" y "Precio a consultar".
export default function Price({ product, size = 'default' }: PriceProps) {
  if (product.price === null) {
    return (
      <p className="text-[15px] leading-tight font-bold text-grafito">
        Precio a consultar
      </p>
    )
  }
  return (
    <p
      className={cn(
        'leading-tight font-extrabold tabular-nums',
        size === 'lg' ? 'text-2xl' : 'text-price',
      )}
    >
      {product.priceFrom && (
        <span className="mr-1 text-small font-semibold text-grafito">
          Desde
        </span>
      )}
      {formatPrice(product.price)}
    </p>
  )
}
