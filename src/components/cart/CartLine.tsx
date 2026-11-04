import { useId, useState } from 'react'
import { Link } from 'react-router'
import { MAX_DETAIL_LENGTH, type CartItem } from '../../lib/cart-item'
import { useCartStore } from '../../lib/cart-store'
import { useUiStore } from '../../lib/ui-store'
import Price from '../catalog/Price'
import ProductImage from '../catalog/ProductImage'
import Button from '../ui/Button'
import { inputClass } from '../ui/input-class'
import { TrashIcon } from '../ui/icons'
import QuantityStepper from '../ui/QuantityStepper'

export default function CartLine({ item }: { item: CartItem }) {
  const updateQuantity = useCartStore((s) => s.updateQuantity)
  const updateDetail = useCartStore((s) => s.updateDetail)
  const removeItem = useCartStore((s) => s.removeItem)
  const closeCart = useUiStore((s) => s.closeCart)
  const detailId = useId()
  // Arranca abierto solo si ya había un detalle guardado (no se cierra mientras se borra el texto).
  const [startOpen] = useState(item.detail !== '')

  return (
    <li className="flex gap-3 border-b border-borde py-4 first:pt-0 last:border-b-0">
      <div className="size-16 shrink-0">
        <ProductImage
          image={
            item.imageUrl
              ? { url: item.imageUrl, alt: item.name, sortOrder: 0 }
              : undefined
          }
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <Link
            to={`/producto/${item.slug}`}
            onClick={closeCart}
            className="flex min-h-11 flex-1 items-center text-product font-bold"
          >
            <span className="line-clamp-2">{item.name}</span>
          </Link>
          <Button
            variant="contorno"
            size="icon"
            aria-label={`Quitar ${item.name} del carrito`}
            onClick={() => removeItem(item.productId)}
          >
            <TrashIcon className="size-5" />
          </Button>
        </div>

        <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
          <Price
            product={{ price: item.unitPrice, priceFrom: item.priceFrom }}
          />
          {item.unitPrice !== null && (
            <span className="text-caption text-lapiz">c/u</span>
          )}
        </div>
        {item.minQuantity > 1 && (
          <p className="mt-1 text-caption text-lapiz">
            Mínimo {item.minQuantity} unidades
          </p>
        )}

        <div className="mt-3">
          <QuantityStepper
            value={item.quantity}
            min={item.minQuantity}
            onChange={(quantity) => updateQuantity(item.productId, quantity)}
          />
        </div>

        <details className="mt-1" open={startOpen}>
          <summary className="flex min-h-11 cursor-pointer items-center text-small font-bold underline underline-offset-4">
            {item.detail
              ? 'Detalle de personalización'
              : 'Agregar detalle de personalización'}
          </summary>
          <label htmlFor={detailId} className="sr-only">
            Detalle de personalización de {item.name}
          </label>
          <textarea
            id={detailId}
            value={item.detail}
            maxLength={MAX_DETAIL_LENGTH}
            rows={3}
            placeholder="Ej.: tonos pastel, con el nombre Sofía"
            onChange={(event) =>
              updateDetail(item.productId, event.target.value)
            }
            className={`${inputClass} resize-y`}
          />
          <p className="mt-1 text-right text-caption text-lapiz tabular-nums">
            {item.detail.length}/{MAX_DETAIL_LENGTH}
          </p>
        </details>
      </div>
    </li>
  )
}
