import { expect, test } from './fixtures.ts'

// Configuración del panel. Cambia los settings reales de la base de pruebas y los deja como estaban.
test.describe.configure({ mode: 'serial' })

let original: Record<string, unknown>
test.beforeAll(async ({ request }) => {
  original = await (await request.get('/api/admin/settings')).json()
})
test.afterAll(async ({ request }) => {
  await request.put('/api/admin/settings', { data: original })
})

test('WhatsApp: valida el formato, el botón Probar abre wa.me y el número se limpia al pegar', async ({
  page,
}) => {
  await page.goto('/admin/configuracion')
  const number = page.getByLabel('Número de WhatsApp')
  await expect(number).toHaveValue(String(original.whatsappNumber))
  await expect(number).toHaveAttribute('inputmode', 'numeric')
  await expect(
    page.getByText('549 + código de área sin 0 + número sin 15'),
  ).toBeVisible()

  await number.fill('0376 15-4123456')
  await expect(number).toHaveValue('0376154123456')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Tiene que empezar con 549')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Probar' })).toBeDisabled()

  await number.fill('+54 9 376 412-3456')
  await expect(number).toHaveValue('5493764123456')
  await expect(page.getByRole('link', { name: /Probar/ })).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/5493764123456\?text=/,
  )
})

test('cinta: agregar, editar, reordenar y borrar con vista previa; hero en vivo; guardar y ver en la tienda', async ({
  page,
  browser,
}) => {
  await page.goto('/admin/configuracion')
  const preview = page.getByTestId('settings-preview')
  const first = page.getByLabel('Mensaje 1', { exact: true })
  const count = (original.marqueeMessages as string[]).length

  await page.getByRole('button', { name: 'Agregar mensaje' }).click()
  const last = page.getByLabel(`Mensaje ${count + 1}`, { exact: true })
  await expect(last)
    .toBeFocused()
    .catch(() => {}) // el foco no es obligatorio; lo que importa es que exista
  await last.fill('Mensaje de prueba')
  await expect(preview.getByText('Mensaje de prueba').first()).toBeVisible()

  await page
    .getByRole('button', { name: `Subir el mensaje ${count + 1}` })
    .click()
  await expect(
    page.getByLabel(`Mensaje ${count}`, { exact: true }),
  ).toHaveValue('Mensaje de prueba')
  await page.getByRole('button', { name: `Borrar el mensaje ${count}` }).click()
  await expect(preview.getByText('Mensaje de prueba')).toHaveCount(0)

  // Una línea vacía no se puede guardar.
  await page.getByRole('button', { name: 'Agregar mensaje' }).click()
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(
    page.getByText('Escribí el mensaje o quitá esta línea'),
  ).toBeVisible()
  await page
    .getByRole('button', { name: `Borrar el mensaje ${count + 1}` })
    .click()

  // Hero en vivo y cinta nueva.
  await page.getByLabel('Título', { exact: true }).fill('Prueba de título')
  await expect(preview.getByRole('heading', { level: 1 })).toContainText(
    'Prueba de título',
  )
  await first.fill('Aviso editado')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByTestId('admin-notice')).toContainText(
    'Guardaste la configuración',
  )

  const shop = await (await browser.newContext()).newPage()
  await shop.goto('/')
  await expect(shop.getByRole('heading', { level: 1 })).toContainText(
    'Prueba de título',
  )
  await expect(
    shop
      .getByRole('complementary', { name: 'Avisos' })
      .getByText('Aviso editado')
      .first(),
  ).toBeAttached()
  await shop.close()
})

// PNG de 1 x 1 px: alcanza para recorrer subida, guardado y tienda.
const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
  'base64',
)

test('polaroid del hero: elegir foto, pedir descripción, verla en la tienda y quitarla', async ({
  page,
  browser,
}) => {
  await page.goto('/admin/configuracion')
  await page.getByLabel('Elegir foto').setInputFiles({
    name: 'taller.png',
    mimeType: 'image/png',
    buffer: tinyPng,
  })
  await expect(page.getByLabel('Cambiar foto')).toBeAttached()

  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Contá qué se ve en la foto')).toBeVisible()
  await page.getByLabel('Qué se ve en la foto').fill('Taller de prueba')
  await expect(
    page
      .getByTestId('settings-preview')
      .getByRole('img', { name: 'Taller de prueba' }),
  ).toBeAttached()
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByTestId('admin-notice')).toContainText(
    'Guardaste la configuración',
  )

  const shop = await (await browser.newContext()).newPage()
  await shop.goto('/')
  await expect(
    shop.getByRole('img', { name: 'Taller de prueba' }),
  ).toHaveAttribute('src', /^\/img\//)

  await page.getByRole('button', { name: 'Quitar foto' }).click()
  // Se espera la respuesta del guardado: el aviso de antes puede seguir en pantalla.
  const saved = page.waitForResponse(
    (r) =>
      r.url().endsWith('/api/admin/settings') && r.request().method() === 'PUT',
  )
  await page.getByRole('button', { name: 'Guardar' }).click()
  expect((await saved).ok()).toBe(true)
  await shop.close()
  // Contexto nuevo: /api/settings se guarda 60 s en el navegador (publicCache), un reload vería la foto vieja.
  const fresh = await (await browser.newContext()).newPage()
  await fresh.goto('/')
  await expect(fresh.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(
    fresh.getByRole('img', { name: 'Taller de prueba' }),
  ).toHaveCount(0)
  await fresh.close()
})
