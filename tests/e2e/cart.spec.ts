import { expect, test, type Page } from '@playwright/test'
import catalog from '../../src/data/catalog.json' with { type: 'json' }

const visible = catalog.products.filter((p) => p.isVisible)
const withMinimum = visible.find((p) => p.minQuantity > 1 && p.price !== null)!
const plain = visible.find((p) => p.minQuantity === 1 && p.price !== null)!

// El botón del header (el aviso también tiene un "Ver carrito", por eso no alcanza con el nombre).
const cartButton = (page: Page) => page.locator('[data-cart-button]')
const toastOf = (page: Page) => page.getByTestId('toast')
const drawer = (page: Page) => page.getByRole('dialog', { name: 'Tu pedido' })

test('Agregar en la tarjeta suma minQuantity unidades, avisa y anima el contador', async ({
  page,
}) => {
  await page.goto('/')
  await page
    .getByRole('button', {
      name: `Agregar ${withMinimum.name} al carrito`,
      exact: true,
    })
    .first()
    .click()

  const toast = toastOf(page)
  await expect(toast).toContainText('Agregado al carrito')
  // El aviso dice qué se agregó y cuántas unidades (la cantidad mínima).
  await expect(toast).toContainText(
    `${withMinimum.minQuantity} × ${withMinimum.name}`,
  )
  // La tarjeta muestra el mínimo antes de agregar.
  await expect(
    page.getByRole('article').filter({ hasText: withMinimum.name }).first(),
  ).toContainText(`Mínimo ${withMinimum.minQuantity} unidades`)
  await expect(cartButton(page)).toHaveAccessibleName('Ver carrito, 1 producto')
  // El contador rebota: la clase de la animación aparece al agregar.
  await expect(cartButton(page).locator('.animate-rebote')).toHaveCount(1)

  // Ver carrito (del aviso) abre el panel con minQuantity unidades.
  await toast.getByRole('button', { name: 'Ver carrito' }).click()
  await expect(drawer(page)).toBeVisible()
  await expect(drawer(page).locator('output')).toHaveText(
    String(withMinimum.minQuantity),
  )
  await expect(drawer(page).getByText(withMinimum.name).first()).toBeVisible()
})

test('en la página de producto agrega la cantidad elegida y el aviso se va solo', async ({
  page,
}) => {
  await page.goto(`/producto/${plain.slug}`)
  await page.getByRole('button', { name: 'Agregar una unidad' }).click()
  await page.getByRole('button', { name: 'Agregar una unidad' }).click()
  await page
    .getByRole('button', { name: 'Agregar al carrito', exact: true })
    .click()
  await expect(toastOf(page)).toContainText('Agregado al carrito')
  await expect(toastOf(page)).toHaveText('', { timeout: 5000 })

  await cartButton(page).click()
  await expect(drawer(page).locator('output')).toHaveText('3')
})

test('el panel se cierra con Escape y el foco vuelve al botón del carrito', async ({
  page,
}) => {
  await page.goto('/')
  await cartButton(page).click()
  await expect(drawer(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toBeHidden()
  await expect(cartButton(page)).toBeFocused()
})

test('tocar afuera cierra el panel (donde hay un costado visible)', async ({
  page,
  viewport,
}) => {
  test.skip(
    viewport!.width < 768,
    'en el celular el panel ocupa toda la pantalla',
  )
  await page.goto('/')
  await cartButton(page).click()
  await expect(drawer(page)).toBeVisible()
  await page.mouse.click(20, 300)
  await expect(drawer(page)).toBeHidden()
  await expect(cartButton(page)).toBeFocused()
})

test('el foco queda atrapado dentro del panel', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('button', {
      name: `Agregar ${plain.name} al carrito`,
      exact: true,
    })
    .first()
    .click()
  await cartButton(page).click()
  await expect(drawer(page)).toBeVisible()
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab')
    // Tab puede salir a la barra del navegador (activeElement = body), pero nunca a la página de atrás.
    expect(
      await page.evaluate(() => {
        const el = document.activeElement
        return el === document.body || !!el?.closest('dialog')
      }),
    ).toBe(true)
  }
})

test('carrito vacío: mensaje y botón Ver catálogo que lleva al catálogo', async ({
  page,
}) => {
  await page.goto(`/producto/${plain.slug}`)
  await cartButton(page).click()
  await expect(drawer(page)).toContainText('Tu carrito está vacío')
  await drawer(page).getByRole('link', { name: 'Ver catálogo' }).click()
  await expect(drawer(page)).toBeHidden()
  await expect(page).toHaveURL(/\/#catalogo$/)
})

test('quitar, cantidad mínima y detalle en el panel', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('button', {
      name: `Agregar ${withMinimum.name} al carrito`,
      exact: true,
    })
    .first()
    .click()
  await cartButton(page).click()

  const min = withMinimum.minQuantity
  await expect(
    drawer(page).getByRole('button', { name: 'Quitar una unidad' }),
  ).toBeDisabled()

  await drawer(page).getByText('Agregar detalle de personalización').click()
  const detail = drawer(page).getByLabel(/^Detalle de personalización de/)
  await detail.fill('tonos pastel, con nombre Sofía')
  await expect(drawer(page).getByText('30/300')).toBeVisible()

  await drawer(page)
    .getByRole('button', { name: `Quitar ${withMinimum.name} del carrito` })
    .click()
  await expect(drawer(page)).toContainText('Tu carrito está vacío')
  await expect(cartButton(page)).toHaveAccessibleName(
    'Ver carrito, 0 productos',
  )
  expect(min).toBeGreaterThan(1)
})

test('el aviso no se va mientras el mouse o el foco están encima', async ({
  page,
  viewport,
}) => {
  test.skip(viewport!.width < 768, 'sin mouse en el celular')
  await page.goto('/')
  await page
    .getByRole('button', {
      name: `Agregar ${plain.name} al carrito`,
      exact: true,
    })
    .first()
    .click()
  await toastOf(page).getByRole('button', { name: 'Ver carrito' }).hover()
  await page.waitForTimeout(3600)
  await expect(toastOf(page)).toContainText('Agregado al carrito')
  await page.mouse.move(5, 5)
  await expect(toastOf(page)).toHaveText('', { timeout: 5000 })
})

test('subtotal por ítem y deshacer al quitar (con el detalle intacto)', async ({
  page,
}) => {
  await page.goto('/')
  await page
    .getByRole('button', {
      name: `Agregar ${withMinimum.name} al carrito`,
      exact: true,
    })
    .first()
    .click()
  await cartButton(page).click()
  const money = (n: number) =>
    new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      maximumFractionDigits: 0,
    })
      .format(n)
      .replace(/\u00a0/g, ' ')
  const subtotal = withMinimum.price! * withMinimum.minQuantity
  await expect(drawer(page)).toContainText(
    `Subtotal: ${withMinimum.priceFrom ? 'Desde ' : ''}${money(subtotal)}`,
  )

  await drawer(page).getByText('Agregar detalle de personalización').click()
  await drawer(page)
    .getByLabel(/^Detalle de personalización de/)
    .fill('con nombre Sofía')
  await drawer(page)
    .getByRole('button', { name: `Quitar ${withMinimum.name} del carrito` })
    .click()
  await expect(drawer(page)).toContainText('Tu carrito está vacío')
  await drawer(page).getByRole('button', { name: 'Deshacer' }).click()
  await expect(drawer(page)).not.toContainText('Tu carrito está vacío')
  await expect(
    drawer(page).getByLabel(/^Detalle de personalización de/),
  ).toHaveValue('con nombre Sofía')
})
