import { expect, expectAccessible, test } from './fixtures.ts'

// Estructura del panel con la identidad simulada de Access (access.dev en wrangler.jsonc: admin@dev.local).

test('la tienda no descarga nada del panel', async ({ page }) => {
  const files: string[] = []
  page.on('response', (r) => files.push(r.url()))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(files.filter((url) => /admin|dnd-kit/i.test(url))).toEqual([])
})

test('entrar a /admin lleva a Productos y muestra el email de la sesión', async ({
  page,
}) => {
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/productos$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Productos')
  await expect(page.getByTestId('admin-email')).toHaveText('admin@dev.local')
})

test('el menú tiene las seis opciones y Salir va al logout de Access', async ({
  page,
}) => {
  await page.goto('/admin/productos')
  const nav = page.getByRole('navigation', { name: 'Panel' })
  for (const name of ['Resumen', 'Productos', 'Categorías', 'Configuración'])
    await expect(nav.getByRole('link', { name })).toBeVisible()
  await expect(
    nav.getByRole('link', { name: /Ver la tienda/ }),
  ).toHaveAttribute('href', '/')
  await expect(nav.getByRole('link', { name: 'Salir' })).toHaveAttribute(
    'href',
    '/cdn-cgi/access/logout',
  )

  await nav.getByRole('link', { name: 'Categorías' }).click()
  await expect(page).toHaveURL(/\/admin\/categorias$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Categorías')
})

test('menú lateral en escritorio, barra inferior en celular', async ({
  page,
}, testInfo) => {
  await page.goto('/admin/productos')
  const box = await page
    .getByRole('navigation', { name: 'Panel' })
    .boundingBox()
  const viewport = page.viewportSize()!
  if (testInfo.project.name === 'escritorio') {
    expect(box!.x).toBe(0)
    expect(box!.width).toBe(240)
  } else if (testInfo.project.name === 'celular') {
    expect(box!.y + box!.height).toBe(viewport.height)
    expect(box!.width).toBe(viewport.width)
    expect(box!.height).toBeGreaterThanOrEqual(44)
  }
  // Nada se sale de la pantalla en ningún ancho.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('si una parte del panel no baja (se publicó otra versión), pide recargar en vez del error técnico', async ({
  page,
}) => {
  await page.route(/ProductsPage/, (route) => route.abort())
  await page.goto('/admin/productos')
  await expect(page.getByRole('alert')).toContainText(
    'No pudimos abrir el panel',
  )
  await expect(page.getByRole('button', { name: 'Recargar' })).toBeVisible()
  await expectAccessible(page)
})

test('Resumen: pedidos y consultas de 30 días y los más consultados, accesible', async ({
  page,
}) => {
  await page.goto('/admin/productos')
  await page
    .getByRole('navigation', { name: 'Panel' })
    .getByRole('link', { name: 'Resumen' })
    .click()
  await expect(page).toHaveURL(/\/admin\/resumen$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Resumen')
  await expect(page.getByText(/^Del \d+ de \S+ al \d+ de \S+/)).toBeVisible()
  for (const label of ['Pedidos', 'Consultas'])
    await expect(
      page.getByRole('term').filter({ hasText: label }),
    ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Los más consultados' }),
  ).toBeVisible()
  await expectAccessible(page)
})
