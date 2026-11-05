import { inArray } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import {
  MAX_UPLOAD_BYTES,
  type UploadResult,
} from '../../src/shared/admin-schema'
import { productImages } from '../db/schema'
import type { AdminEnv } from '../middleware/access'
import { ApiError } from '../middleware/errors'

// La miniatura vive al lado de la foto: products/<uuid>.webp -> products/<uuid>-thumb.webp.
export const thumbKeyFor = (r2Key: string) =>
  r2Key.replace(/\.webp$/, '-thumb.webp')

// El tipo real sale de los primeros bytes, no del que declara el navegador: así /img nunca sirve otra cosa
// (un HTML, un SVG con scripts) como si fuera una foto.
function sniffImageType(bytes: Uint8Array) {
  const ascii = (from: number, to: number) =>
    String.fromCharCode(...bytes.subarray(from, to))
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return 'image/jpeg'
  if (bytes[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png'
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp'
  return undefined
}

async function readImage(form: FormData, field: 'image' | 'thumb') {
  const file = form.get(field)
  if (!(file instanceof File))
    throw new ApiError(400, 'invalid_upload', `Falta el archivo "${field}"`)
  if (file.size > MAX_UPLOAD_BYTES)
    throw new ApiError(413, 'file_too_large', 'La imagen pesa más de 5 MB')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const contentType = sniffImageType(bytes)
  if (!contentType)
    throw new ApiError(415, 'unsupported_type', 'Solo JPEG, PNG o WebP')
  return { bytes, contentType }
}

// POST /api/admin/uploads (multipart): "image" (hasta 1600 px) y "thumb" (600 px), ya achicadas en el navegador.
// shortcut: si la foto se sube y el producto nunca se guarda, queda huérfana en R2; con pocas fotos no importa.
// Si algún día pesa, limpiar las claves de R2 que no estén en product_images.
export const uploadsRoute = new Hono<AdminEnv>().post('/', async (c) => {
  const form = await c.req.formData().catch(() => {
    throw new ApiError(
      400,
      'invalid_upload',
      'Mandá la imagen como multipart/form-data',
    )
  })
  const [image, thumb] = await Promise.all([
    readImage(form, 'image'),
    readImage(form, 'thumb'),
  ])
  // La clave termina en .webp aunque un navegador sin WebP (Safari) mande JPEG: lo que usa el navegador
  // para mostrarla es el Content-Type guardado, no la extensión.
  const r2Key = `products/${crypto.randomUUID()}.webp`
  const thumbKey = thumbKeyFor(r2Key)
  await Promise.all([
    c.env.IMAGES.put(r2Key, image.bytes, {
      httpMetadata: { contentType: image.contentType },
    }),
    c.env.IMAGES.put(thumbKey, thumb.bytes, {
      httpMetadata: { contentType: thumb.contentType },
    }),
  ])
  const body: UploadResult = {
    url: `/img/${r2Key}`,
    thumbUrl: `/img/${thumbKey}`,
    r2Key,
  }
  return c.json(body, 201)
})

const hasBody = (object: R2Object): object is R2ObjectBody => 'body' in object

// GET /img/<clave>: público. Cada clave es un uuid que nunca se reescribe, así que el navegador puede
// guardarla un año sin volver a preguntar (immutable). Con If-None-Match responde 304 sin bajar la foto.
export const imagesRoute = new Hono<{ Bindings: Env }>().get(
  '/*',
  async (c) => {
    const key = c.req.path.replace(/^\/img\//, '')
    const object = key
      ? await c.env.IMAGES.get(key, { onlyIf: c.req.raw.headers })
      : null
    if (!object) throw new ApiError(404, 'not_found', 'No existe esa imagen')
    const headers = new Headers()
    object.writeHttpMetadata(headers)
    headers.set('ETag', object.httpEtag)
    headers.set('Cache-Control', 'public, max-age=31536000, immutable')
    headers.set('X-Content-Type-Options', 'nosniff')
    // Sin body = no pasó la condición (el navegador ya la tiene): 304.
    return hasBody(object)
      ? new Response(object.body, { headers })
      : new Response(null, { status: 304, headers })
  },
)

// Borra de R2 las fotos (y sus miniaturas) que ya no usa ninguna fila de product_images: un duplicado
// comparte las del original, así que solo se borran cuando nadie las usa.
// Se llama después de guardar en D1; si R2 falla quedan fotos huérfanas, pero el producto ya se guardó.
export async function deleteUnusedImages(env: Env, keys: (string | null)[]) {
  const candidates = [...new Set(keys.filter((k) => k !== null))]
  if (candidates.length === 0) return
  try {
    const used = await drizzle(env.DB)
      .select({ key: productImages.r2Key })
      .from(productImages)
      .where(inArray(productImages.r2Key, candidates))
    const unused = candidates.filter((k) => !used.some((u) => u.key === k))
    if (unused.length > 0)
      await env.IMAGES.delete(unused.flatMap((k) => [k, thumbKeyFor(k)]))
  } catch (err) {
    console.error('No se pudieron borrar fotos de R2', err)
  }
}
