import type { Product } from '../../shared/catalog-schema'
import ProductCard from './ProductCard'

// Una fila de escritorio (4) o dos de celular: lo que se ve sin scrollear.
const ABOVE_THE_FOLD = 4

type ProductGridProps = {
  products: Product[]
  /** La grilla es lo primero de la página: sus primeras fotos cargan ya, con prioridad (mejora el LCP). */
  priority?: boolean
}

// 2 columnas en celular, 3 desde 640px, 4 desde 1024px (DESIGN.md).
export default function ProductGrid({ products, priority }: ProductGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
      {products.map((product, i) => (
        <li key={product.id} className="reveal">
          <ProductCard
            product={product}
            eager={priority && i < ABOVE_THE_FOLD}
          />
        </li>
      ))}
    </ul>
  )
}
