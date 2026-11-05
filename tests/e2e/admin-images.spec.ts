import { expect, test } from '@playwright/test'

// Fotos del panel en un navegador real, contra `npm run dev`: R2 simulado e identidad de Access simulada
// (access.dev en wrangler.jsonc). No depende del ancho de pantalla: corre solo en escritorio.
const desktopOnly = () =>
  test.skip(test.info().project.name !== 'escritorio', 'No depende del ancho')

test('achica a 1600 y 600 px en WebP, sube a R2 y /img la sirve con caché de un año', async ({
  page,
}) => {
  desktopOnly()
  await page.goto('/')
  const result = await page.evaluate(async () => {
    // Vite sirve el módulo tal cual está en src/ (la ruta va en una variable para que TS no la resuelva).
    const modulePath = '/src/lib/upload-image.ts'
    const { prepareImage, uploadImage } = await import(
      /* @vite-ignore */ modulePath
    )
    // "Foto" de prueba de 3000 x 2000 en PNG, como la que podría elegir la dueña.
    const canvas = new OffscreenCanvas(3000, 2000)
    const ctx = canvas.getContext('2d')!
    const gradient = ctx.createLinearGradient(0, 0, 3000, 2000)
    gradient.addColorStop(0, '#f5c518')
    gradient.addColorStop(1, '#1d4ed8')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 3000, 2000)
    const original = await canvas.convertToBlob({ type: 'image/png' })

    const sizeOf = async (blob: Blob) => {
      const bitmap = await createImageBitmap(blob)
      return [bitmap.width, bitmap.height]
    }
    const { image, thumb } = await prepareImage(original)
    const uploaded = await uploadImage(original)
    const served = await fetch(uploaded.url)
    return {
      types: [image.type, thumb.type],
      image: await sizeOf(image),
      thumb: await sizeOf(thumb),
      uploaded,
      status: served.status,
      contentType: served.headers.get('Content-Type'),
      cacheControl: served.headers.get('Cache-Control'),
      etag: served.headers.get('ETag'),
      servedSize: await sizeOf(await served.blob()),
      thumbStatus: (await fetch(uploaded.thumbUrl)).status,
    }
  })

  expect(result.types).toEqual(['image/webp', 'image/webp'])
  expect(result.image).toEqual([1600, 1067])
  expect(result.thumb).toEqual([600, 400])
  expect(result.uploaded.r2Key).toMatch(/^products\/[0-9a-f-]+\.webp$/)
  expect(result).toMatchObject({
    status: 200,
    contentType: 'image/webp',
    cacheControl: 'public, max-age=31536000, immutable',
    servedSize: [1600, 1067],
    thumbStatus: 200,
  })
  expect(result.etag).toBeTruthy()
})

test('/img de una foto que no existe da 404, no la página de la tienda', async ({
  request,
}) => {
  desktopOnly()
  const res = await request.get('/img/products/no-existe.webp')
  expect(res.status()).toBe(404)
})
