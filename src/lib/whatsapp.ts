import { anyUnpriced, lineTotal, sumPriced, type CartItem } from './cart-item'
import { formatPrice } from './format-price'

// Se usa wa.me (link universal) y no whatsapp:// ni la API: abre la app en el celular y WhatsApp Web en la compu,
// sin cuenta Business ni backend. El mensaje viaja en la URL, así que los mensajes muy largos pueden cortarse
// (se corta en unos pocos miles de caracteres, y cada tilde o emoji pesa 6-12 en la URL).

// Link wa.me: el número sale de settings (solo dígitos, con 54 y 9) y el mensaje va codificado.
export function buildWhatsAppUrl(phone: string, message: string): string {
  if (!/^\d{10,}$/.test(phone))
    throw new Error(
      `Número de WhatsApp inválido ("${phone}"): tiene que ser solo dígitos, con código de país, al menos 10`,
    )
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}

// El espacio de Intl para pesos es "no separable" (U+00A0): en el mensaje va uno común.
const money = (value: number) => formatPrice(value).replace(/\u00a0/g, ' ')

export const buildGeneralInquiryMessage = (businessName: string) =>
  `Hola ${businessName}, quería hacer una consulta.`

// Para la pantalla de error: no hay settings, así que no lleva el nombre del negocio.
export const buildCatalogErrorMessage = () =>
  'Hola! No me carga el catálogo en la web y quería hacer una consulta.'

export function buildProductInquiryMessage(
  product: { name: string },
  productUrl: string,
  quantity: number,
  businessName: string,
): string {
  return [
    `¡Hola ${businessName}! 👋 Quería consultar por este producto:`,
    '',
    `${product.name} × ${quantity}`,
    productUrl,
  ].join('\n')
}

function itemPrice(item: CartItem): string {
  const total = lineTotal(item)
  if (total === null) return 'Precio a consultar'
  return `${item.priceFrom ? 'Desde ' : ''}${money(total)}`
}

export function buildOrderMessage(
  items: CartItem[],
  customer: { name: string; comments?: string },
  settings: { businessName: string },
  siteUrl: string,
): string {
  if (items.length === 0)
    throw new Error('No se puede armar un pedido con el carrito vacío')

  const lines = items.flatMap((item, i) => [
    `${i + 1}) ${item.name} × ${item.quantity} — ${itemPrice(item)}`,
    ...(item.detail.trim()
      ? [`   Detalle: ${item.detail.trim().replace(/\n/g, '\n   ')}`]
      : []),
  ])

  const priced = items.some((item) => item.unitPrice !== null)
  const total = priced
    ? `Total estimado: ${money(sumPriced(items))}${anyUnpriced(items) ? ' (+ productos a consultar)' : ''}`
    : 'Total: a confirmar'

  const comments = customer.comments?.trim()

  return [
    `¡Hola ${settings.businessName}! 👋 Quiero hacer este pedido:`,
    '',
    ...lines,
    '',
    total,
    '',
    `Nombre: ${customer.name.trim()}`,
    ...(comments ? [`Comentarios: ${comments}`] : []),
    '',
    `Pedido armado desde ${siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}`,
  ].join('\n')
}
