import type { Product } from '../../shared/catalog-schema'
import ProductCard from './ProductCard'

// 2 columnas en celular, 3 desde 640px, 4 desde 1024px (DESIGN.md).
export default function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  )
}
