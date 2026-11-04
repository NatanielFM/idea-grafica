import { describe, expect, it } from 'vitest'
import { formatPrice } from './format-price'

describe('formatPrice', () => {
  it('formatea pesos argentinos sin decimales', () => {
    expect(formatPrice(12000).replace(/\s/g, ' ')).toBe('$ 12.000')
  })
})
