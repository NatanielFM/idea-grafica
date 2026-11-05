import { trackEvent } from '../../lib/events'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import {
  selectEstimatedTotal,
  selectHasUnpricedItems,
  selectItemCount,
  useCartStore,
} from '../../lib/cart-store'
import { formatPrice } from '../../lib/format-price'
import type { CartItem } from '../../lib/cart-item'
import { OrderFormSchema, type OrderForm } from '../../lib/order-form'
import { productQuery } from '../../lib/queries'
import { SITE_URL } from '../../lib/site'
import { useUiStore } from '../../lib/ui-store'
import { buildOrderMessage, buildWhatsAppUrl } from '../../lib/whatsapp'
import type { Product, Settings } from '../../shared/catalog-schema'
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
  const removeItem = useCartStore((s) => s.removeItem)
  const restoreItem = useCartStore((s) => s.restoreItem)
  const count = useCartStore(selectItemCount)
  const total = useCartStore(selectEstimatedTotal)
  const hasUnpriced = useCartStore(selectHasUnpricedItems)
  // Después de confirmar: 'opened' = se abrió WhatsApp en otra pestaña; 'asking' = la clienta volvió y se le
  // pregunta si pudo enviarlo. Preguntar antes de que vuelva podía vaciarle el carrito con el envío sin hacer.
  const [sent, setSent] = useState<{
    url: string
    phase: 'opened' | 'asking'
  } | null>(null)
  // Último ítem quitado, para ofrecer "Deshacer" un rato.
  const [removed, setRemoved] = useState<{
    item: CartItem
    index: number
  } | null>(null)
  // Nombres de los productos que se sacaron porque la dueña los ocultó o eliminó desde la última visita.
  const [unavailable, setUnavailable] = useState<string[]>([])
  const queryClient = useQueryClient()

  const form = useForm<OrderForm>({
    resolver: zodResolver(OrderFormSchema),
    defaultValues: { name: customerName, comments: '' },
    mode: 'onTouched', // el error del nombre aparece al salir del campo, no solo al confirmar
  })
  const { errors } = form.formState

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // Al abrir el carrito se vuelve a pedir cada producto a la API (staleTime: 0 ignora el caché de 5 minutos):
  // se actualizan nombre y precio, y los que ya no están visibles se sacan y se avisa.
  // shortcut: un pedido por ítem y por slug; si la dueña cambia el slug de un producto, ese ítem se saca.
  // Si hay muchos ítems, pasar a un endpoint que reciba varios ids.
  useEffect(() => {
    if (!open) return
    const items = useCartStore.getState().items
    if (items.length === 0) return
    void Promise.allSettled(
      items.map((item) =>
        queryClient.fetchQuery({ ...productQuery(item.slug), staleTime: 0 }),
      ),
    ).then((results) => {
      // Un pedido que falló (sin conexión) no saca nada: el ítem queda con los datos que tenía.
      const fresh = new Map<string, Product | null>()
      results.forEach((result, i) => {
        if (result.status === 'fulfilled')
          fresh.set(items[i].productId, result.value)
      })
      const gone = useCartStore.getState().refreshItems(fresh)
      if (gone.length > 0) setUnavailable(gone.map((item) => item.name))
    })
  }, [open, queryClient])

  const phase = sent?.phase
  useEffect(() => {
    if (phase !== 'opened') return
    // Al volver de WhatsApp (otra pestaña o app) la página vuelve a estar visible: ahí se pregunta.
    const onVisible = () => {
      if (document.visibilityState === 'visible')
        setSent((current) => current && { ...current, phase: 'asking' })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [phase])

  useEffect(() => {
    if (phase === 'asking') promptRef.current?.focus() // el botón de confirmar desaparece: el foco pasa a la pregunta
  }, [phase])

  useEffect(() => {
    if (!removed) return
    const timer = setTimeout(() => setRemoved(null), 8000)
    return () => clearTimeout(timer)
  }, [removed])

  const handleRemove = (item: CartItem) => {
    setRemoved({
      item,
      index: items.findIndex((i) => i.productId === item.productId),
    })
    removeItem(item.productId)
  }

  const onSubmit = (values: OrderForm) => {
    setCustomerName(values.name)
    const message = buildOrderMessage(items, values, settings, SITE_URL)
    const url = buildWhatsAppUrl(settings.whatsappNumber, message)
    window.open(url, '_blank', 'noopener,noreferrer')
    trackEvent(
      'order',
      items.map((i) => i.productId),
    )
    setSent({ url, phase: 'opened' })
  }

  const finish = (emptyCart: boolean) => {
    setSent(null)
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
        setSent(null)
        setRemoved(null)
        setUnavailable([])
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

        <div role="status">
          {unavailable.length > 0 && (
            <div className="flex items-center justify-between gap-3 border-b border-borde bg-amarillo-suave py-1 pr-2 pl-4 text-small font-bold">
              <span className="min-w-0">
                {unavailable.length === 1
                  ? `Sacamos ${unavailable[0]} de tu pedido: ya no está disponible`
                  : `Sacamos de tu pedido productos que ya no están disponibles: ${unavailable.join(', ')}`}
              </span>
              <button
                type="button"
                onClick={() => setUnavailable([])}
                className="min-h-11 shrink-0 cursor-pointer rounded-pill px-3 font-extrabold underline underline-offset-4"
              >
                Entendido
              </button>
            </div>
          )}
          {removed && (
            <div className="flex items-center justify-between gap-3 border-b border-borde bg-amarillo-suave py-1 pr-2 pl-4 text-small font-bold">
              <span className="min-w-0 truncate">
                Quitaste {removed.item.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  restoreItem(removed.item, removed.index)
                  setRemoved(null)
                }}
                className="min-h-11 shrink-0 cursor-pointer rounded-pill px-3 font-extrabold underline underline-offset-4"
              >
                Deshacer
              </button>
            </div>
          )}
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
                  <CartLine
                    key={item.productId}
                    item={item}
                    onRemove={handleRemove}
                  />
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
                  help="Para todo el pedido: fecha, retiro o envío. Lo de cada producto va en su detalle."
                  error={errors.comments?.message}
                >
                  <textarea
                    id="pedido-comentarios"
                    rows={2}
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

            <div className="shrink-0 border-t-[1.5px] border-tinta bg-papel px-4 pt-2 pb-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-bold">Total estimado</p>
                <p className="text-price font-extrabold tabular-nums">
                  {total > 0 ? formatPrice(total) : 'A confirmar'}
                </p>
              </div>
              <p className="text-[13px] text-lapiz">
                {hasUnpriced && total > 0 && '+ productos a consultar. '}
                Los precios finales se confirman por WhatsApp
              </p>

              {sent?.phase === 'asking' ? (
                <div
                  ref={promptRef}
                  tabIndex={-1}
                  role="group"
                  aria-label="Confirmar envío del pedido"
                  className="mt-2 outline-none"
                >
                  <p className="font-bold">
                    ¿Pudiste enviar el pedido por WhatsApp?
                  </p>
                  {/* El botón primario es el que no borra nada */}
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Button variant="tinta" onClick={() => finish(false)}>
                      No, volver al pedido
                    </Button>
                    <Button variant="contorno" onClick={() => finish(true)}>
                      Sí, lo envié
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <Button
                    type="submit"
                    variant="whatsapp"
                    className="mt-2 w-full"
                  >
                    Confirmar pedido por WhatsApp
                  </Button>
                  {sent && (
                    <a
                      href={sent.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center text-small font-bold underline underline-offset-4"
                    >
                      ¿No se abrió WhatsApp? Abrilo de nuevo
                    </a>
                  )}
                </>
              )}
            </div>
          </form>
        )}
      </div>
    </dialog>
  )
}
