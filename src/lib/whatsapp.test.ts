import { describe, expect, it } from 'vitest'
import { whatsappUrl } from './whatsapp'

describe('whatsappUrl', () => {
  it('sin mensaje devuelve solo el link al número', () => {
    expect(whatsappUrl('5493765497890')).toBe('https://wa.me/5493765497890')
  })

  it('codifica el mensaje', () => {
    expect(whatsappUrl('5493765497890', 'Hola, busco tarjetas & más')).toBe(
      'https://wa.me/5493765497890?text=Hola%2C%20busco%20tarjetas%20%26%20m%C3%A1s',
    )
  })
})
