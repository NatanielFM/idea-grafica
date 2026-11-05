import { readFileSync } from 'node:fs'
import { devices, expect, test, type Page } from './fixtures.ts'
import catalog from '../../src/data/catalog.json' with { type: 'json' }

const PHONE = '5493765497890'
const { businessName } = catalog.settings
const visible = catalog.products.filter((p) => p.isVisible)
// Tres productos distintos: con precio, con "Desde" y a consultar.
const priced = visible.find((p) => p.price !== null && !p.priceFrom)!
const from = visible.find((p) => p.price !== null && p.priceFrom)!
const unpriced = visible.find((p) => p.price === null)!

// La URL pública es la misma que lee la app; nunca se escribe a mano. Como Vite, la variable de entorno
// (la del CI) gana sobre el .env.
const siteUrl = (() => {
  if (process.env.VITE_SITE_URL) return process.env.VITE_SITE_URL
  for (const file of ['.env', '.env.example']) {
    try {
      const match = /^VITE_SITE_URL=(.+)$/m.exec(readFileSync(file, 'utf8'))
      if (match) return match[1].trim()
    } catch {
      /* el archivo no existe: se prueba el siguiente */
    }
  }
  throw new Error('Falta VITE_SITE_URL en .env')
})()
const siteHost = siteUrl.replace(/^https?:\/\//, '')

const money = (value: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  })
    .format(value)
    .replace(/\u00a0/g, ' ')

const cartButton = (page: Page) => page.locator('[data-cart-button]')
const drawer = (page: Page) => page.getByRole('dialog', { name: 'Tu pedido' })

/** wa.me no se visita de verdad: se responde una página vacía y se mira a qué URL se intentó ir. */
async function stubWhatsApp(page: Page) {
  await page.context().route('https://wa.me/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<title>wa.me</title>',
    }),
  )
}

const messageOf = (url: string) => {
  const parsed = new URL(url)
  expect(parsed.origin).toBe('https://wa.me')
  expect(parsed.pathname).toBe(`/${PHONE}`)
  return parsed.searchParams.get('text')!
}

const addFromCard = (page: Page, name: string) =>
  page
    .getByRole('button', { name: `Agregar ${name} al carrito`, exact: true })
    .first()
    .click()

test('pedido completo: agregar 3, recargar, cambiar cantidades, validar el nombre y confirmar', async ({
  page,
  context,
}) => {
  await stubWhatsApp(page)
  await page.goto('/')
  for (const p of [priced, from, unpriced]) await addFromCard(page, p.name)
  await expect(cartButton(page)).toHaveAccessibleName(
    'Ver carrito, 3 productos',
  )

  // El carrito sobrevive a recargar la página (localStorage).
  await page.reload()
  await expect(cartButton(page)).toHaveAccessibleName(
    'Ver carrito, 3 productos',
  )
  await cartButton(page).click()
  const row = (name: string) =>
    drawer(page).getByRole('listitem').filter({ hasText: name })

  // Cantidades: cada una arranca en su mínimo.
  for (const p of [priced, from, unpriced])
    await expect(row(p.name).locator('output')).toHaveText(
      String(p.minQuantity),
    )
  const more = (name: string) =>
    row(name).getByRole('button', { name: 'Agregar una unidad' })
  await more(priced.name).click()
  await more(priced.name).click()
  await more(from.name).click()
  const q1 = priced.minQuantity + 2
  const q2 = from.minQuantity + 1
  const q3 = unpriced.minQuantity
  await expect(row(priced.name).locator('output')).toHaveText(String(q1))
  await expect(row(from.name).locator('output')).toHaveText(String(q2))

  await row(priced.name).getByText('Agregar detalle de personalización').click()
  await row(priced.name)
    .getByLabel(/^Detalle de personalización de/)
    .fill('tonos pastel, con nombre Sofía')

  // Sin nombre no se abre WhatsApp: aparece el error y el foco va al campo.
  const confirm = drawer(page).getByRole('button', {
    name: 'Confirmar pedido por WhatsApp',
  })
  await confirm.click()
  await expect(drawer(page).getByText('Escribí tu nombre')).toBeVisible()
  await expect(drawer(page).getByLabel('Tu nombre')).toBeFocused()
  await page.waitForTimeout(300)
  expect(context.pages()).toHaveLength(1)

  // Con nombre: abre wa.me en una pestaña nueva con el mensaje exacto.
  await drawer(page).getByLabel('Tu nombre').fill('Ana')
  await drawer(page)
    .getByLabel(/^Comentarios/)
    .fill('lo necesito para el 20/11')
  const [popup] = await Promise.all([
    context.waitForEvent('page'),
    confirm.click(),
  ])
  await popup.waitForLoadState()
  expect(messageOf(popup.url())).toBe(
    [
      `¡Hola ${businessName}! 👋 Quiero hacer este pedido:`,
      '',
      `1) ${priced.name} × ${q1} — ${money(priced.price! * q1)}`,
      '   Detalle: tonos pastel, con nombre Sofía',
      `2) ${from.name} × ${q2} — Desde ${money(from.price! * q2)}`,
      `3) ${unpriced.name} × ${q3} — Precio a consultar`,
      '',
      `Total estimado: ${money(priced.price! * q1 + from.price! * q2)} (+ productos a consultar)`,
      '',
      'Nombre: Ana',
      'Comentarios: lo necesito para el 20/11',
      '',
      `Pedido armado desde ${siteHost}`,
    ].join('\n'),
  )
  await popup.close()

  // La pregunta no aparece hasta que la clienta vuelve de WhatsApp (la página vuelve a estar visible);
  // mientras tanto queda el link para reabrirlo. Acá se simula el regreso con el evento.
  const question = drawer(page).getByText(
    '¿Pudiste enviar el pedido por WhatsApp?',
  )
  await expect(question).toHaveCount(0)
  await expect(
    drawer(page).getByRole('link', { name: /Abrilo de nuevo/ }),
  ).toHaveAttribute('rel', /noopener/)
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange')),
  )
  await expect(question).toBeVisible()

  // "No, volver al pedido" (el primario) conserva el carrito; "Sí, lo envié" lo vacía.
  await drawer(page)
    .getByRole('button', { name: 'No, volver al pedido' })
    .click()
  await expect(row(priced.name)).toBeVisible()
  await expect(confirm).toBeVisible()

  const [again] = await Promise.all([
    context.waitForEvent('page'),
    confirm.click(),
  ])
  await again.close()
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange')),
  )
  await drawer(page).getByRole('button', { name: 'Sí, lo envié' }).click()
  await expect(drawer(page)).toContainText('Tu carrito está vacío')
  await expect(cartButton(page)).toHaveAccessibleName(
    'Ver carrito, 0 productos',
  )

  // El nombre queda guardado para el próximo pedido.
  await page.reload()
  await expect(cartButton(page)).toHaveAccessibleName(
    'Ver carrito, 0 productos',
  )
  await addFromCard(page, priced.name)
  await cartButton(page).click()
  await expect(drawer(page).getByLabel('Tu nombre')).toHaveValue('Ana')
})

test('pedido sin ningún precio: Total a confirmar', async ({
  page,
  context,
}) => {
  await stubWhatsApp(page)
  await page.goto('/')
  await addFromCard(page, unpriced.name)
  await cartButton(page).click()
  await expect(drawer(page).getByText('A confirmar')).toBeVisible()
  await drawer(page).getByLabel('Tu nombre').fill('Ana')
  const [popup] = await Promise.all([
    context.waitForEvent('page'),
    drawer(page)
      .getByRole('button', { name: 'Confirmar pedido por WhatsApp' })
      .click(),
  ])
  await popup.waitForLoadState()
  const message = messageOf(popup.url())
  expect(message).toContain('Total: a confirmar')
  expect(message).not.toContain('Comentarios:')
  expect(message).not.toContain('Detalle:')
})

// --- Consultas directas, con el perfil de un Android y el de un iPhone ---
// Chromium con el viewport, el user agent y el táctil de cada teléfono. No es Safari real: WebKit no está instalado.
const withoutBrowserType = (device: (typeof devices)[string]) => {
  const copy = { ...device } as Partial<typeof device>
  delete copy.defaultBrowserType // test.use no admite cambiar de navegador dentro de un describe
  return copy
}
const profiles = {
  'Android (Pixel 7)': withoutBrowserType(devices['Pixel 7']),
  'iPhone (iPhone 14)': withoutBrowserType(devices['iPhone 14']),
}

for (const [profileName, profile] of Object.entries(profiles)) {
  test.describe(profileName, () => {
    test.use(profile)
    test.beforeEach(({ browserName }, info) => {
      test.skip(
        browserName !== 'chromium' || info.project.name !== 'celular',
        'los perfiles ya traen su propia pantalla',
      )
    })

    test('los tres botones de WhatsApp abren wa.me con el mensaje y el link correctos', async ({
      page,
      context,
    }) => {
      await stubWhatsApp(page)
      const product = visible.find((p) => p.minQuantity > 1)!
      const inquiry = (quantity: number) =>
        `¡Hola ${businessName}! 👋 Quería consultar por este producto:\n\n${product.name} × ${quantity}\n${siteUrl}/producto/${product.slug}`

      // 1) Consultar en la tarjeta: lleva la cantidad mínima.
      await page.goto('/')
      const cardLink = page
        .getByRole('link', {
          name: `Consultar por WhatsApp sobre ${product.name} (se abre en una pestaña nueva)`,
        })
        .first()
      await expect(cardLink).toHaveAttribute('target', '_blank')
      await expect(cardLink).toHaveAttribute('rel', /noopener/)
      let [popup] = await Promise.all([
        context.waitForEvent('page'),
        cardLink.click(),
      ])
      await popup.waitForLoadState()
      expect(messageOf(popup.url())).toBe(inquiry(product.minQuantity))
      await popup.close()

      // 2) Consultar por WhatsApp en la página de producto: lleva la cantidad elegida.
      await page.goto(`/producto/${product.slug}`)
      await page.getByRole('button', { name: 'Agregar una unidad' }).click()
      const pageLink = page.getByRole('link', {
        name: `Consultar por WhatsApp sobre ${product.name} (se abre en una pestaña nueva)`,
      })
      await expect(pageLink).toHaveAttribute('rel', /noopener/)
      ;[popup] = await Promise.all([
        context.waitForEvent('page'),
        pageLink.click(),
      ])
      await popup.waitForLoadState()
      expect(messageOf(popup.url())).toBe(inquiry(product.minQuantity + 1))
      await popup.close()

      // 3) Botón flotante: mensaje general; se oculta con el panel del carrito abierto.
      const fab = page.getByRole('link', {
        name: 'Escribinos por WhatsApp',
        exact: true,
      })
      await expect(fab).toHaveAttribute('rel', /noopener/)
      ;[popup] = await Promise.all([context.waitForEvent('page'), fab.click()])
      await popup.waitForLoadState()
      expect(messageOf(popup.url())).toBe(
        `Hola ${businessName}, quería hacer una consulta.`,
      )
      await popup.close()

      await cartButton(page).click()
      await expect(drawer(page)).toBeVisible()
      await expect(fab).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(fab).toBeVisible()
    })

    test('el botón flotante no tapa los botones Agregar', async ({ page }) => {
      const fab = page.getByRole('link', {
        name: 'Escribinos por WhatsApp',
        exact: true,
      })
      // Un botón queda "tapado" si algo cubre su centro o si el flotante le deja menos de 44 px tocables.
      // maxCovered = cuántos px del ancho puede pisar el flotante (0 en la barra fija, que reserva su esquina).
      const expectClear = async (
        button: ReturnType<Page['locator']>,
        maxCovered: number,
      ) => {
        const fabBox = (await fab.boundingBox())!
        const box = (await button.boundingBox())!
        const sameRows =
          box.y < fabBox.y + fabBox.height && box.y + box.height > fabBox.y
        const covered = sameRows
          ? Math.max(
              0,
              Math.min(box.x + box.width, fabBox.x + fabBox.width) -
                Math.max(box.x, fabBox.x),
            )
          : 0
        expect(
          covered,
          'el flotante pisa demasiado del botón',
        ).toBeLessThanOrEqual(maxCovered)
        expect(
          box.width - covered,
          'queda poco botón tocable',
        ).toBeGreaterThanOrEqual(44)
        const reachable = await button.evaluate((el) => {
          const r = el.getBoundingClientRect()
          return el.contains(
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
          )
        })
        expect(reachable, 'algo tapa el centro del botón').toBe(true)
      }

      // Página de producto: la barra fija de compra (arriba) y el botón de la página (al llegar a él).
      await page.goto(`/producto/${priced.slug}`)
      const bar = page.getByRole('region', { name: 'Comprar' })
      await expect(bar).toBeVisible()
      await expectClear(bar.getByRole('button', { name: /^Agregar/ }), 0)
      const inline = page.getByRole('button', {
        name: 'Agregar al carrito',
        exact: true,
      })
      await inline.evaluate((el) => el.scrollIntoView({ block: 'end' }))
      await expect(bar).toHaveCount(0)
      await expectClear(inline, 64)

      // Grilla: cada Agregar de la primera, la del medio y la última tarjeta, pegado al borde de abajo.
      await page.goto('/')
      const buttons = page.getByRole('button', {
        name: /^Agregar .* al carrito$/,
      })
      const count = await buttons.count()
      for (const i of [0, Math.floor(count / 2), count - 1]) {
        const button = buttons.nth(i)
        await button.evaluate((el) => el.scrollIntoView({ block: 'end' }))
        await expectClear(button, 64)
      }
    })
  })
}
