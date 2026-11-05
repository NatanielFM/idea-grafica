import { env, exports } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  AdminProductSchema,
  UploadResultSchema,
  type UploadResult,
} from '../../src/shared/admin-schema'
import { ProductSchema } from '../../src/shared/catalog-schema'
import { asAdmin } from '../test/admin'
import { seedTestData } from '../test/seed'

beforeEach(() => seedTestData(env.DB))

const bytes = (...parts: (string | number[])[]) =>
  new Uint8Array(
    parts.flatMap((p) =>
      typeof p === 'string' ? [...p].map((ch) => ch.charCodeAt(0)) : p,
    ),
  )
// Solo importa la cabecera: el Worker reconoce el tipo por los primeros bytes.
const webp = bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8 ', [1, 2, 3])
const jpeg = bytes([0xff, 0xd8, 0xff, 0xe0], 'JFIF')
const png = bytes([0x89], 'PNG', [0x0d, 0x0a, 0x1a, 0x0a])

const form = (
  files: Record<string, Uint8Array<ArrayBuffer>>,
  type = 'image/webp',
) => {
  const data = new FormData()
  for (const [field, content] of Object.entries(files))
    data.append(field, new File([content], `${field}.bin`, { type }))
  return data
}

const upload = async (image = webp, thumb = webp) => {
  const res = await asAdmin(
    '/api/admin/uploads',
    'POST',
    form({ image, thumb }),
  )
  expect(res.status).toBe(201)
  return UploadResultSchema.parse(await res.json())
}

const getImg = (url: string, headers: HeadersInit = {}) =>
  exports.default.fetch(`http://localhost${url}`, { headers })

const inR2 = async (key: string) => (await env.IMAGES.head(key)) !== null
const thumbKey = (r2Key: string) => r2Key.replace('.webp', '-thumb.webp')

const imageOf = (u: UploadResult, alt = 'Foto') => ({ ...u, alt, sortOrder: 1 })

describe('POST /api/admin/uploads', () => {
  it('guarda foto y miniatura en R2 y devuelve { url, thumbUrl, r2Key }', async () => {
    const result = await upload()
    expect(result.r2Key).toMatch(/^products\/[0-9a-f-]{36}\.webp$/)
    expect(result).toEqual({
      url: `/img/${result.r2Key}`,
      thumbUrl: `/img/${thumbKey(result.r2Key)}`,
      r2Key: result.r2Key,
    })
    const stored = await env.IMAGES.get(result.r2Key)
    expect(stored?.httpMetadata?.contentType).toBe('image/webp')
    expect(await inR2(thumbKey(result.r2Key))).toBe(true)
  })

  it('acepta JPEG y PNG y guarda su tipo real', async () => {
    const result = await upload(jpeg, png)
    expect(
      (await env.IMAGES.head(result.r2Key))?.httpMetadata?.contentType,
    ).toBe('image/jpeg')
    expect(
      (await env.IMAGES.head(thumbKey(result.r2Key)))?.httpMetadata
        ?.contentType,
    ).toBe('image/png')
  })

  it.each([
    [
      'un archivo que no es imagen, aunque diga image/png',
      415,
      () =>
        form(
          { image: bytes('<svg onload=alert(1)>'), thumb: webp },
          'image/png',
        ),
    ],
    [
      'más de 5 MB',
      413,
      () => {
        const big = new Uint8Array(5 * 1024 * 1024 + 1)
        big.set(webp)
        return form({ image: big, thumb: webp })
      },
    ],
    ['sin miniatura', 400, () => form({ image: webp })],
  ])('%s: %i', async (_, status, body) => {
    const res = await asAdmin('/api/admin/uploads', 'POST', body())
    expect(res.status).toBe(status)
  })

  it('un cuerpo que no es multipart: 400', async () => {
    const res = await asAdmin('/api/admin/uploads', 'POST', { image: 'x' })
    expect(res.status).toBe(400)
  })
})

describe('GET /img/*', () => {
  it('es público, con caché de un año, immutable y ETag; 304 si ya la tenés', async () => {
    const { url } = await upload()
    const res = await getImg(url)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('image/webp')
    expect(res.headers.get('Cache-Control')).toBe(
      'public, max-age=31536000, immutable',
    )
    const etag = res.headers.get('ETag')
    expect(etag).toBeTruthy()
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(webp)

    const again = await getImg(url, { 'If-None-Match': etag! })
    expect(again.status).toBe(304)
    expect(await again.text()).toBe('')
  })

  it('404 si no existe', async () => {
    expect((await getImg('/img/products/no-existe.webp')).status).toBe(404)
    expect((await getImg('/img/')).status).toBe(404)
  })
})

describe('las fotos se borran de R2 con su producto', () => {
  const createWith = async (...uploads: UploadResult[]) => {
    const res = await asAdmin('/api/admin/products', 'POST', {
      name: 'Agenda',
      images: uploads.map((u, i) => ({ ...imageOf(u), sortOrder: i })),
    })
    expect(res.status).toBe(201)
    return AdminProductSchema.parse(await res.json())
  }

  it('la tienda ve la miniatura pero no la clave de R2', async () => {
    const product = await createWith(await upload())
    const res = await exports.default.fetch(
      `http://localhost/api/products/${product.slug}`,
    )
    const [image] = ProductSchema.parse(await res.json()).images
    expect(image.thumbUrl).toBe(product.images[0].thumbUrl)
    expect(image).not.toHaveProperty('r2Key')
  })

  it('al sacar una foto en el PUT se borra de R2; la que queda, no', async () => {
    const [kept, removed] = [await upload(), await upload()]
    const product = await createWith(kept, removed)
    const res = await asAdmin(`/api/admin/products/${product.id}`, 'PUT', {
      name: 'Agenda',
      images: [imageOf(kept)],
    })
    expect(res.status).toBe(200)
    expect(await inR2(removed.r2Key)).toBe(false)
    expect(await inR2(thumbKey(removed.r2Key))).toBe(false)
    expect(await inR2(kept.r2Key)).toBe(true)
  })

  it('al borrar el producto se borran sus fotos', async () => {
    const photo = await upload()
    const product = await createWith(photo)
    expect(
      (await asAdmin(`/api/admin/products/${product.id}`, 'DELETE')).status,
    ).toBe(204)
    expect(await inR2(photo.r2Key)).toBe(false)
    expect(await inR2(thumbKey(photo.r2Key))).toBe(false)
  })

  it('un duplicado comparte las fotos: se borran recién cuando no las usa nadie', async () => {
    const photo = await upload()
    const original = await createWith(photo)
    const copy = AdminProductSchema.parse(
      await (
        await asAdmin(`/api/admin/products/${original.id}/duplicate`, 'POST')
      ).json(),
    )
    await asAdmin(`/api/admin/products/${original.id}`, 'DELETE')
    expect(await inR2(photo.r2Key)).toBe(true) // la copia la sigue usando
    await asAdmin(`/api/admin/products/${copy.id}`, 'DELETE')
    expect(await inR2(photo.r2Key)).toBe(false)
  })
})
