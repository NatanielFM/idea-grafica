import { UploadResultSchema } from '../shared/admin-schema'
import { ApiRequestError } from './api'

// Antes de subir, el navegador achica la foto y la pasa a WebP: una foto de celular de 4 MB queda en
// unos cientos de KB, sube rápido con datos móviles y ocupa poco en R2.
export const IMAGE_MAX_SIDE = 1600
export const THUMB_MAX_SIDE = 600
export const QUALITY = 0.82

/** Medidas para que el lado mayor no pase de `max`, sin deformar. Nunca agranda. */
export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

async function encode(bitmap: ImageBitmap, max: number) {
  const { width, height } = fitWithin(bitmap.width, bitmap.height, max)
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Este navegador no puede procesar la imagen')
  ctx.drawImage(bitmap, 0, 0, width, height)
  const webp = await canvas.convertToBlob({
    type: 'image/webp',
    quality: QUALITY,
  })
  if (webp.type === 'image/webp') return webp
  // Un navegador que no codifica WebP (Safari) devuelve PNG, que pesa mucho: entonces JPEG.
  // JPEG no tiene transparencia: se pinta blanco detrás para que no quede negro.
  ctx.globalCompositeOperation = 'destination-over'
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  return canvas.convertToBlob({ type: 'image/jpeg', quality: QUALITY })
}

/** La foto (lado mayor de 1600 px como máximo) y su miniatura de 600 px para las tarjetas. */
export async function prepareImage(file: Blob) {
  // createImageBitmap respeta la orientación EXIF: las fotos verticales del celular no quedan acostadas.
  const bitmap = await createImageBitmap(file)
  try {
    return {
      image: await encode(bitmap, IMAGE_MAX_SIDE),
      thumb: await encode(bitmap, THUMB_MAX_SIDE),
    }
  } finally {
    bitmap.close()
  }
}

/** Achica, sube a R2 y devuelve { url, thumbUrl, r2Key } para guardar como imagen del producto. */
export async function uploadImage(file: Blob) {
  const { image, thumb } = await prepareImage(file)
  const form = new FormData()
  form.append('image', image, 'image')
  form.append('thumb', thumb, 'thumb')
  const res = await fetch('/api/admin/uploads', { method: 'POST', body: form })
  if (!res.ok)
    throw new ApiRequestError(
      res.status,
      `POST /api/admin/uploads respondió ${res.status}`,
    )
  return UploadResultSchema.parse(await res.json())
}
