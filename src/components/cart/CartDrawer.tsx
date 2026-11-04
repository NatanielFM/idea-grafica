import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import {
  selectEstimatedTotal,
  selectHasUnpricedItems,
  selectItemCount,
  useCartStore,
} from '../../lib/cart-store'
import { formatPrice } from '../../lib/format-price'
import { OrderFormSchema, type OrderForm } from '../../lib/order-form'
import { SITE_URL } from '../../lib/site'
import { useUiStore } from '../../lib/ui-store'
import { buildOrderMessage, buildWhatsAppUrl } from '../../lib/whatsapp'
import type { Settings } from '../../shared/catalog-schema'
import EmptyState from '../catalog/EmptyState'
import Button, { ButtonLink } from '../ui/Button'
import Field from '../ui/Field'
import { inputClass } from '../ui/input-class'
import { CloseIcon } from '../ui/icons'
import CartLine from './CartLine'

// Panel lateral del carrito (DESIGN.md: Cart Drawer). Usa <dialog> con showModal(): el navegador ya se encarga de
// atrapar el foco, cerrar con Escape y dejar inerte el resto de la página; acá solo se agrega "tocar afuera".
export default function CartDrawer({ settings }: { settings: Settings }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const promptRef = useRef<HTMLDivElement>(null)
  const open = useUiStore((s) => s.cartOpen)
  const closeCart = useUiStore((s) => s.closeCart)
  const items = useCartStore((s) => s.items)
  const customerName = useCartStore((s) => s.customerName)
  const setCustomerName = useCartStore((s) => s.setCustomerName)
  const clear = useCartStore((s) => s.clear)
  const count = useCartStore(selectItemCount)
  const total = useCartStore(selectEstimatedTotal)
  const hasUnpriced = useCartStore(selectHasUnpricedItems)
  // Link de WhatsApp del pedido ya enviado: mientras exista, el pie pregunta si pudo enviarlo.
  const [sentUrl, setSentUrl] = useState<string | null>(null)

  const form = useForm<OrderForm>({
    resolver: zodResolver(OrderFormSchema),
    defaultValues: { name: customerName, comments: '' },
  })
  const { errors } = form.formState

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    if (sentUrl) promptRef.current?.focus() // el botón de confirmar desaparece: el foco pasa a la pregunta
  }, [sentUrl])

  const onSubmit = (values: OrderForm) => {
    setCustomerName(values.name)
    const message = buildOrderMessage(items, values, settings, SITE_URL)
    const url = buildWhatsAppUrl(settings.whatsappNumber, message)
    window.open(url, '_blank', 'noopener,noreferrer')
    setSentUrl(url)
  }

  const finish = (emptyCart: boolean) => {
    setSentUrl(null)
    if (!emptyCart) return
    clear()
    form.reset({ name: customerName, comments: '' })
  }

  const plural = count === 1 ? 'producto' : 'productos'

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="carrito-titulo"
      onClose={() => {
        closeCart()
        setSentUrl(null)
        // El foco vuelve al botón del carrito, aunque el panel se haya abierto desde el aviso "Ver carrito".
        document.querySelector<HTMLElement>('[data-cart-button]')?.focus()
      }}
      // Un clic en el fondo oscuro (::backdrop) llega con el <dialog> mismo como destino.
      onClick={(event) => {
        if (event.target === event.currentTarget) closeCart()
      }}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-none translate-x-full overflow-hidden border-l-[1.5px] border-tinta bg-papel p-0 text-tinta transition-[translate,display,overlay] transition-discrete duration-250 backdrop:bg-tinta/40 open:translate-x-0 md:max-w-[420px] md:rounded-l-card starting:open:translate-x-full"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b-[1.5px] border-tinta px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2
              id="carrito-titulo"
              className="font-display text-[32px] leading-none"
            >
              Tu pedido
            </h2>
            {count > 0 && (
              <p className="mt-1 text-small text-grafito">
                {count} {plural}
              </p>
            )}
          </div>
          <Button
            variant="contorno"
            size="icon"
            aria-label="Cerrar carrito"
            onClick={closeCart}
          >
            <CloseIcon className="size-5" />
          </Button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 overflow-y-auto">
            <EmptyState message="Tu carrito está vacío… ¡por ahora!">
              <ButtonLink to="/#catalogo" variant="tinta" onClick={closeCart}>
                Ver catálogo
              </ButtonLink>
            </EmptyState>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="flex-1 overflow-y-auto px-4 py-4">
              <ul>
                {items.map((item) => (
                  <CartLine key={item.productId} item={item} />
                ))}
              </ul>

              <div className="mt-4 flex flex-col gap-4 border-t border-borde pt-4">
                <Field
                  id="pedido-nombre"
                  label="Tu nombre"
                  error={errors.name?.message}
                >
                  <input
                    id="pedido-nombre"
                    type="text"
                    autoComplete="given-name"
                    enterKeyHint="next"
                    aria-required="true"
                    aria-invalid={errors.name ? true : undefined}
                    aria-describedby={
                      errors.name ? 'pedido-nombre-error' : undefined
                    }
                    className={inputClass}
                    {...form.register('name')}
                  />
                </Field>
                <Field
                  id="pedido-comentarios"
                  label="Comentarios"
                  optional
                  error={errors.comments?.message}
                >
                  <textarea
                    id="pedido-comentarios"
                    rows={3}
                    placeholder="Ej.: lo necesito para el 20/11"
                    aria-invalid={errors.comments ? true : undefined}
                    aria-describedby={
                      errors.comments ? 'pedido-comentarios-error' : undefined
                    }
                    className={`${inputClass} resize-y`}
                    {...form.register('comments')}
                  />
                </Field>
              </div>
            </div>

            <div className="shrink-0 border-t-[1.5px] border-tinta bg-papel px-4 pt-3 pb-4">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-bold">Total estimado</p>
                <p className="text-price font-extrabold tabular-nums">
                  {total > 0 ? formatPrice(total) : 'A confirmar'}
                </p>
              </div>
              {hasUnpriced && total > 0 && (
                <p className="text-right text-small font-bold text-grafito">
                  + productos a consultar
                </p>
              )}
              <p className="mt-1 text-[13px] text-lapiz">
                Los precios finales se confirman por WhatsApp
              </p>

              {sentUrl ? (
                <div
                  ref={promptRef}
                  tabIndex={-1}
                  role="group"
                  aria-label="Confirmar envío del pedido"
                  className="mt-3 outline-none"
                >
                  <p className="font-bold">
                    ¿Pudiste enviar el pedido por WhatsApp?
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Button variant="tinta" onClick={() => finish(true)}>
                      Vaciar carrito
                    </Button>
                    <Button variant="contorno" onClick={() => finish(false)}>
                      Mantenerlo
                    </Button>
                  </div>
                  <a
                    href={sentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex min-h-11 items-center text-small font-bold underline underline-offset-4"
                  >
                    ¿No se abrió WhatsApp? Abrilo de nuevo
                  </a>
                </div>
              ) : (
                <Button
                  type="submit"
                  variant="whatsapp"
                  className="mt-3 w-full"
                >
                  Confirmar pedido por WhatsApp
                </Button>
              )}
            </div>
          </form>
        )}
      </div>
    </dialog>
  )
}
