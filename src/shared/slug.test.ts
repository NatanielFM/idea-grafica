import { describe, expect, it } from 'vitest'
import { SlugSchema } from './catalog-schema'
import { slugify, uniqueSlug } from './slug'

describe('slugify', () => {
  it.each([
    ['Tarjetón 15 AÑOS!', 'tarjeton-15-anos'],
    ['  Bolsas   de papel  ', 'bolsas-de-papel'],
    ['Taza 100% ñoña (copia)', 'taza-100-nona-copia'],
    ['★★★', ''],
  ])('%s -> %s', (name, slug) => {
    expect(slugify(name)).toBe(slug)
    if (slug) expect(SlugSchema.parse(slug)).toBe(slug)
  })
})

describe('uniqueSlug', () => {
  it('usa la base si está libre y si no agrega -2, -3', () => {
    expect(uniqueSlug('taza', [])).toBe('taza')
    expect(uniqueSlug('taza', ['taza'])).toBe('taza-2')
    expect(uniqueSlug('taza', ['taza', 'taza-2', 'taza-4'])).toBe('taza-3')
  })
})
