import { describe, expect, it } from 'vitest'
import { ProductInputSchema } from '../shared/admin-schema'
import {
  emptyProductForm,
  formToInput,
  formToPreview,
  ProductFormSchema,
  type ProductFormValues,
} from './admin-product-form'

// La forma de clave que crea POST /api/admin/uploads (el esquema no acepta otra).
const r2Key = 'products/00000000-0000-4000-8000-00000000000a.webp'
const photo = {
  url: `/img/${r2Key}`,
  thumbUrl: `/img/${r2Key.replace('.webp', '-thumb.webp')}`,
  r2Key,
  alt: 'Taza blanca',
  sortOrder: 9,
}
const valid: ProductFormValues = {
  ...emptyProductForm,
  name: 'Taza',
  slug: 'taza',
  price: '7000',
  images: [photo],
}
const issues = (v: ProductFormValues) =>
  Object.fromEntries(
    (ProductFormSchema.safeParse(v).error?.issues ?? []).map((i) => [
      i.path.join('.'),
      i.message,
    ]),
  )

describe('ProductFormSchema', () => {
  it('acepta un formulario completo', () => {
    expect(ProductFormSchema.safeParse(valid).success).toBe(true)
  })

  it('pide nombre, link válido y descripción corta de hasta 140', () => {
    const errors = issues({
      ...valid,
      name: ' ',
      slug: 'No Valido',
      shortDescription: 'x'.repeat(141),
    })
    expect(errors.name).toMatch(/nombre/)
    expect(errors.slug).toMatch(/minúsculas/)
    expect(errors.shortDescription).toMatch(/140/)
  })

  it('el precio es obligatorio salvo en "Sin precio" y solo admite números enteros', () => {
    expect(issues({ ...valid, price: '' }).price).toMatch(/precio/)
    expect(issues({ ...valid, price: '10,5' }).price).toMatch(/solo números/)
    expect(
      issues({ ...valid, priceMode: 'from', price: '' }).price,
    ).toBeDefined()
    expect(
      issues({ ...valid, priceMode: 'consult', price: '' }).price,
    ).toBeUndefined()
  })

  it('cantidad mínima: entero de 1 en adelante', () => {
    expect(issues({ ...valid, minQuantity: '0' }).minQuantity).toMatch(
      /1 o más/,
    )
    expect(issues({ ...valid, minQuantity: '' }).minQuantity).toBeDefined()
  })

  it('cada foto necesita su texto alternativo, con el error en esa foto', () => {
    const errors = issues({
      ...valid,
      images: [photo, { ...photo, alt: '  ' }],
    })
    expect(errors['images.1.alt']).toMatch(/Describí la foto/)
    expect(errors['images.0.alt']).toBeUndefined()
  })
})

describe('formToInput', () => {
  it('arma algo que el Worker acepta, con el orden de las fotos', () => {
    const input = formToInput({
      ...valid,
      images: [photo, { ...photo, url: '/img/products/b.webp' }],
    })
    expect(input.images.map((i) => i.sortOrder)).toEqual([1, 2])
    expect(ProductInputSchema.safeParse(input).success).toBe(true)
  })

  it('"Desde" manda priceFrom y "Sin precio" borra el precio', () => {
    expect(formToInput({ ...valid, priceMode: 'from' })).toMatchObject({
      price: 7000,
      priceFrom: true,
    })
    expect(formToInput({ ...valid, priceMode: 'consult' })).toMatchObject({
      price: null,
      priceFrom: false,
    })
  })
})

describe('formToPreview', () => {
  it('con el formulario vacío muestra un nombre de ejemplo y "Precio a consultar"', () => {
    const preview = formToPreview({ ...emptyProductForm })
    expect(preview.name).toBe('Nombre del producto')
    expect(preview.price).toBeNull()
  })
})
