import { describe, expect, it } from 'vitest'
import type { CartItem } from './cart-item'
import {
  buildGeneralInquiryMessage,
  buildOrderMessage,
  buildProductInquiryMessage,
  buildWhatsAppUrl,
} from './whatsapp'

const PHONE = '5493765497890'
const settings = { businessName: 'Idea Gráfica' }
const SITE = 'https://idea-grafica.medinanataniel7.workers.dev'

const item = (overrides: Partial<CartItem> = {}): CartItem => ({
  productId: 'p1',
  slug: 'tarjetas',
  name: 'Tarjetas personalizadas',
  unitPrice: 600,
  priceFrom: false,
  minQuantity: 1,
  quantity: 20,
  imageUrl: null,
  detail: '',
  ...overrides,
})
const unpriced = (overrides: Partial<CartItem> = {}) =>
  item({
    productId: 'p2',
    name: 'Bolsa kraft con logo',
    unitPrice: null,
    quantity: 10,
    ...overrides,
  })

describe('buildWhatsAppUrl', () => {
  it('arma el link con el mensaje codificado', () => {
    expect(buildWhatsAppUrl(PHONE, 'Hola')).toBe(
      `https://wa.me/${PHONE}?text=Hola`,
    )
  })

  it('codifica tildes, eñes, emojis, & # ? y saltos de línea', () => {
    const message = 'Año ñandú 👋 & # ?\nsegunda línea'
    const url = buildWhatsAppUrl(PHONE, message)
    const text = url.split('?text=')[1]
    expect(text).not.toMatch(/[ &#?\n]/)
    expect(text).toContain('%C3%B1') // ñ
    expect(text).toContain('%F0%9F%91%8B') // 👋
    expect(text).toContain('%26%20%23%20%3F') // & # ?
    expect(text).toContain('%0A') // salto de línea
    expect(decodeURIComponent(text)).toBe(message) // ida y vuelta sin pérdidas
    // el & y el # codificados no parten la URL en otro parámetro ni en un fragmento
    const parsed = new URL(url)
    expect(parsed.searchParams.get('text')).toBe(message)
    expect(parsed.hash).toBe('')
  })

  it.each([
    '+5493765497890',
    '54 9 376 5497890',
    '549376',
    '',
    'abc1234567890',
  ])('rechaza el número inválido %j', (phone) => {
    expect(() => buildWhatsAppUrl(phone, 'Hola')).toThrow(
      /Número de WhatsApp inválido/,
    )
  })
})

describe('mensajes de consulta', () => {
  it('consulta de producto con link y cantidad', () => {
    expect(
      buildProductInquiryMessage(
        { name: 'Agenda 2027' },
        `${SITE}/producto/agenda-2027`,
        3,
        'Idea Gráfica',
      ),
    ).toBe(
      `¡Hola Idea Gráfica! 👋 Quería consultar por este producto:\n\nAgenda 2027 × 3\n${SITE}/producto/agenda-2027`,
    )
  })

  it('consulta general', () => {
    expect(buildGeneralInquiryMessage('Idea Gráfica')).toBe(
      'Hola Idea Gráfica, quería hacer una consulta.',
    )
  })
})

describe('buildOrderMessage', () => {
  it('arma el pedido con el formato exacto', () => {
    const message = buildOrderMessage(
      [
        item({
          unitPrice: 600,
          quantity: 20,
          detail: 'tonos pastel, con nombre Sofía',
        }),
        unpriced(),
      ],
      { name: 'Ana', comments: 'lo necesito para el 20/11' },
      settings,
      SITE,
    )
    expect(message).toBe(
      [
        '¡Hola Idea Gráfica! 👋 Quiero hacer este pedido:',
        '',
        '1) Tarjetas personalizadas × 20 — $ 12.000',
        '   Detalle: tonos pastel, con nombre Sofía',
        '2) Bolsa kraft con logo × 10 — Precio a consultar',
        '',
        'Total estimado: $ 12.000 (+ productos a consultar)',
        '',
        'Nombre: Ana',
        'Comentarios: lo necesito para el 20/11',
        '',
        'Pedido armado desde idea-grafica.medinanataniel7.workers.dev',
      ].join('\n'),
    )
    expect(message).not.toMatch(/\u00a0/) // espacios comunes, no "no separables"
  })

  it('sin detalle ni comentarios esas líneas no aparecen', () => {
    const message = buildOrderMessage(
      [item()],
      { name: 'Ana', comments: '  ' },
      settings,
      SITE,
    )
    expect(message).not.toContain('Detalle:')
    expect(message).not.toContain('Comentarios:')
  })

  it('el detalle de varias líneas queda indentado bajo su ítem', () => {
    const message = buildOrderMessage(
      [item({ detail: 'línea uno\nlínea dos' })],
      { name: 'Ana' },
      settings,
      SITE,
    )
    expect(message).toContain('   Detalle: línea uno\n   línea dos')
  })

  it('ítems "Desde" muestran Desde delante del subtotal', () => {
    const message = buildOrderMessage(
      [item({ priceFrom: true })],
      { name: 'Ana' },
      settings,
      SITE,
    )
    expect(message).toContain('× 20 — Desde $ 12.000')
  })

  describe('total', () => {
    it('todos con precio: sin aviso de productos a consultar', () => {
      const message = buildOrderMessage(
        [item(), item({ productId: 'p3', unitPrice: 100, quantity: 5 })],
        { name: 'Ana' },
        settings,
        SITE,
      )
      expect(message).toContain('Total estimado: $ 12.500\n')
      expect(message).not.toContain('a consultar)')
    })

    it('mezcla: suma lo que tiene precio y avisa del resto', () => {
      const message = buildOrderMessage(
        [item(), unpriced()],
        { name: 'Ana' },
        settings,
        SITE,
      )
      expect(message).toContain(
        'Total estimado: $ 12.000 (+ productos a consultar)',
      )
    })

    it('ninguno con precio: Total: a confirmar', () => {
      const message = buildOrderMessage(
        [unpriced()],
        { name: 'Ana' },
        settings,
        SITE,
      )
      expect(message).toContain('Total: a confirmar')
      expect(message).not.toContain('Total estimado')
    })
  })

  it('carrito vacío lanza error', () => {
    expect(() =>
      buildOrderMessage([], { name: 'Ana' }, settings, SITE),
    ).toThrow(/vacío/)
  })
})
