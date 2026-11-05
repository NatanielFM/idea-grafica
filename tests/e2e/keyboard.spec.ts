import { expect, test, type Page } from '@playwright/test'

// Recorrido solo con teclado: orden del foco, aro visible, nada tapado por lo fijo y Escape cierra buscador y carrito.

// Con Tab antes de que React dibuje la página, el foco cae en el body: esperamos el h1 y la primera tarjeta
// (el hero sale antes que los productos, que llegan por la API).
const open = async (page: Page) => {
  await page.goto('/')
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.getByRole('article').first().waitFor()
}

const focusedName = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null
    return (el?.getAttribute('aria-label') ?? el?.textContent ?? '').trim()
  })

// El aro de foco (DESIGN.md): contorno amarillo de 3px. En las tarjetas lo dibuja la tarjeta entera.
const focusRingVisible = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement
    const target = el.matches('a[data-card-link]') ? el.closest('article')! : el
    const s = getComputedStyle(target)
    return (
      (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 3) ||
      s.boxShadow !== 'none'
    )
  })

// Lo que se ve en el centro del borde superior del elemento enfocado tiene que ser el elemento mismo
// (o su tarjeta), no el header, los chips pegajosos ni el botón flotante.
const focusNotObscured = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement
    const box = el.getBoundingClientRect()
    const owner = el.closest('article') ?? el
    return [box.top + 2, box.bottom - 2].every((y) => {
      const hit = document.elementFromPoint(box.left + box.width / 2, y)
      return !!hit && owner.contains(hit)
    })
  })

test('el orden del foco arranca por saltar al contenido, el header y el hero', async ({
  page,
  viewport,
}) => {
  await open(page)
  const expected = [
    'Saltar al contenido',
    'Idea Gráfica',
    viewport!.width >= 768 ? '' : 'Buscar', // en tablet y escritorio, el input del buscador (sin texto propio)
    'Ver carrito, 0 productos',
    'Ver catálogo',
  ]
  for (const name of expected) {
    await page.keyboard.press('Tab')
    expect(await focusedName(page)).toBe(name)
    expect(await focusRingVisible(page)).toBe(true)
  }
})

test('saltar al contenido lleva el foco al hero', async ({ page }) => {
  await open(page)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  expect(await focusedName(page)).toBe('Ver catálogo')
})

test('recorriendo el catálogo con Tab y Shift+Tab, el foco siempre se ve', async ({
  page,
}) => {
  await open(page)
  const steps: Array<'Tab' | 'Shift+Tab'> = [
    ...Array<'Tab'>(45).fill('Tab'),
    ...Array<'Shift+Tab'>(30).fill('Shift+Tab'),
  ]
  for (const [i, key] of steps.entries()) {
    await page.keyboard.press(key)
    const name = await focusedName(page)
    expect(await focusRingVisible(page), `${i} ${key} ${name}: aro`).toBe(true)
    expect(await focusNotObscured(page), `${i} ${key} ${name}: tapado`).toBe(
      true,
    )
  }
})

test('Escape cierra el buscador del celular y el foco vuelve a la lupa', async ({
  page,
  viewport,
}) => {
  test.skip(
    viewport!.width >= 768,
    'en tablet y escritorio el buscador está siempre abierto',
  )
  await open(page)
  const toggle = page.getByRole('button', { name: 'Buscar' })
  await toggle.focus()
  await page.keyboard.press('Enter')
  const search = page.getByRole('searchbox', { name: 'Buscar productos' })
  await expect(search).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(search).toBeHidden()
  await expect(toggle).toBeFocused()
})

test('el carrito se abre con Enter, Escape lo cierra y el foco vuelve al botón', async ({
  page,
}) => {
  await open(page)
  const cartButton = page.locator('[data-cart-button]')
  await cartButton.focus()
  await page.keyboard.press('Enter')
  const drawer = page.getByRole('dialog', { name: 'Tu pedido' })
  await expect(drawer).toBeVisible()
  // El foco entra al panel y se ve.
  await page.keyboard.press('Tab')
  expect(
    await page.evaluate(() => !!document.activeElement?.closest('dialog')),
  ).toBe(true)
  expect(await focusRingVisible(page)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(cartButton).toBeFocused()
})
