import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test'
import { sameOrigin } from './same-origin.ts'

// Productos del panel contra `npm run dev` (D1, R2 y Access simulados). Todo lo que se crea lleva el prefijo "E2E "
// y se borra al terminar (también los restos de una corrida cortada). Corre en el proyecto "admin".
test.describe.configure({ mode: 'serial' })

// PNG de 1 × 1 píldora: alcanza para que el navegador la achique y la suba a R2.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const photo = (name: string) => ({
  name,
  mimeType: 'image/png',
  buffer: PNG,
})

type Item = { id: string; name: string }
const list = async (
  request: APIRequestContext,
  kind: 'products' | 'categories',
) => {
  const body = await (await request.get(`/api/admin/${kind}?limit=100`)).json()
  return (kind === 'products' ? body.items : body) as Item[]
}
async function cleanup(request: APIRequestContext) {
  for (const p of await list(request, 'products'))
    if (p.name.startsWith('E2E '))
      await request.delete(`/api/admin/products/${p.id}`, sameOrigin)
  for (const c of await list(request, 'categories'))
    if (c.name.startsWith('E2E '))
      await request.delete(`/api/admin/categories/${c.id}`, sameOrigin)
}
test.beforeAll(({ request }) => cleanup(request))
test.afterAll(({ request }) => cleanup(request))

const notice = (page: Page) => page.getByTestId('admin-notice')
const fillName = (page: Page, name: string) =>
  page.getByLabel('Nombre', { exact: true }).fill(name)
const row = (page: Page, name: string) =>
  page.getByRole('row').filter({ hasText: name })

test('validación: mensajes claros junto a cada campo y contador de 140', async ({
  page,
}) => {
  await page.goto('/admin/productos/nuevo')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Poné un nombre para el producto')).toBeVisible()
  await expect(page.getByTestId('admin-notice')).toContainText(
    'Hay campos para revisar',
  )
  await expect(page.getByText('Poné el precio en pesos')).toBeVisible()
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveAttribute(
    'aria-invalid',
    'true',
  )

  await page.getByLabel('Descripción corta').fill('x'.repeat(141))
  await expect(page.getByTestId('short-count')).toHaveText('141 / 140')
  await expect(page.getByText('Es muy larga: el máximo es 140')).toBeVisible()

  // Sin precio no pide precio; "Desde" sí.
  await page.getByText('Sin precio (a consultar)').click()
  await expect(page.getByLabel('Precio en pesos')).toHaveCount(0)
  await page.getByText('Desde', { exact: true }).click()
  await expect(page.getByLabel('Precio en pesos')).toBeVisible()
  // Teclado numérico y solo dígitos.
  await expect(page.getByLabel('Precio en pesos')).toHaveAttribute(
    'inputmode',
    'numeric',
  )
  await expect(page.getByLabel('Cantidad mínima')).toHaveAttribute(
    'inputmode',
    'numeric',
  )
  await page.getByLabel('Precio en pesos').fill('12.500 pesos')
  await expect(page.getByLabel('Precio en pesos')).toHaveValue('12500')
  await expect(page.getByText(/Se ve así: Desde\s\$\s12\.500/)).toBeVisible()
})

test('el link sigue al nombre hasta que se edita a mano; la vista previa usa la tarjeta de la tienda', async ({
  page,
}) => {
  await page.goto('/admin/productos/nuevo')
  await fillName(page, 'E2E Tarjetón Ñandú')
  await expect(page.getByLabel('Link del producto')).toHaveValue(
    'e2e-tarjeton-nandu',
  )
  await expect(page.getByTestId('product-url')).toContainText(
    '/producto/e2e-tarjeton-nandu',
  )

  await page.getByLabel('Link del producto').fill('mi-link')
  await fillName(page, 'E2E Otro nombre')
  await expect(page.getByLabel('Link del producto')).toHaveValue('mi-link')

  await page.getByLabel('Link del producto').fill('Mal Link!')
  await page.getByLabel('Link del producto').blur()
  await expect(
    page.getByText('Usá minúsculas, números y guiones'),
  ).toBeVisible()

  // Vista previa en vivo: nombre, descripción, precio "Desde" y mínimo, con el mismo ProductCard.
  await page.getByLabel('Descripción corta').fill('Con sobre incluido')
  await page.getByText('Desde', { exact: true }).click()
  await page.getByLabel('Precio en pesos').fill('8500')
  await page.getByLabel('Cantidad mínima').fill('10')
  const preview = page.getByRole('article')
  await expect(
    preview.getByRole('heading', { name: 'E2E Otro nombre' }),
  ).toBeVisible()
  await expect(preview).toContainText('Con sobre incluido')
  await expect(preview).toContainText('Desde')
  await expect(preview).toContainText(/\$\s8\.500/)
  await expect(preview).toContainText('Mínimo 10 unidades')
})

test('crear un producto con categoría nueva y fotos reordenables, y verlo en la tienda', async ({
  page,
  browser,
}) => {
  await page.goto('/admin/productos/nuevo')
  await fillName(page, 'E2E Taza de prueba')
  await page.getByLabel('Descripción corta').fill('Taza blanca')
  await page.getByLabel('Precio en pesos').fill('7000')

  // Categoría nueva sin salir del formulario: queda elegida.
  await page.getByRole('button', { name: 'Nueva categoría' }).click()
  await page.getByRole('dialog').getByLabel('Nombre').fill('E2E Tazas')
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Guardar' })
    .click()
  const chips = page.getByRole('group', { name: 'Categorías del producto' })
  await expect(
    chips.getByRole('button', { name: 'E2E Tazas' }),
  ).toHaveAttribute('aria-pressed', 'true')

  // Dos fotos: se suben a R2, la primera es la principal y el texto alternativo es obligatorio.
  await page
    .getByLabel('Elegir fotos del producto')
    .setInputFiles([photo('a.png'), photo('b.png')])
  await expect(page.getByLabel('Texto alternativo')).toHaveCount(2)
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(
    page.getByText('Describí la foto en pocas palabras'),
  ).toHaveCount(2)

  const alts = page.getByLabel('Texto alternativo')
  await alts.nth(0).fill('Taza vista de frente')
  await alts.nth(1).fill('Taza vista de lado')
  // "Hacer principal" sobre la segunda: pasa al primer lugar.
  await page.getByRole('button', { name: 'Hacer principal la foto 2' }).click()
  await expect(alts.nth(0)).toHaveValue('Taza vista de lado')
  await expect(page.getByText('Principal', { exact: true })).toHaveCount(1)
  await page.getByRole('button', { name: 'Mover la foto 1 después' }).click()
  await expect(alts.nth(0)).toHaveValue('Taza vista de frente')
  await expect(page.getByRole('article').getByRole('img')).toHaveAttribute(
    'alt',
    'Taza vista de frente',
  )

  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(notice(page)).toContainText(
    'Creaste el producto E2E Taza de prueba',
  )
  await expect(page).toHaveURL(/\/admin\/productos$/)
  await expect(row(page, 'E2E Taza de prueba')).toContainText('E2E Tazas')
  await expect(row(page, 'E2E Taza de prueba')).toContainText(/\$\s7\.000/)

  // La tienda (contexto nuevo: sin caché) ya lo muestra, con su foto.
  const shop = await (await browser.newContext()).newPage()
  await shop.goto('/producto/e2e-taza-de-prueba')
  await expect(shop.getByRole('heading', { level: 1 })).toHaveText(
    'E2E Taza de prueba',
  )
  await expect(
    shop.getByRole('img', { name: 'Taza vista de frente' }).first(),
  ).toBeVisible()
  await shop.close()
})

test('lista: búsqueda, filtro por categoría (y Sin categoría) e interruptores', async ({
  page,
  request,
}) => {
  const res = await request.post('/api/admin/products', {
    data: { name: 'E2E Sin categoría', price: 100 },
  })
  expect(res.status()).toBe(201)

  await page.goto('/admin/productos')
  await page.getByLabel('Buscar productos').fill('E2E Taza')
  await expect(row(page, 'E2E Taza de prueba')).toBeVisible()
  await expect(row(page, 'E2E Sin categoría')).toHaveCount(0)
  await expect(page.getByText('1 producto con esos filtros')).toBeVisible()

  await page.getByLabel('Buscar productos').fill('')
  await page
    .getByLabel('Filtrar por categoría')
    .selectOption({ label: 'Sin categoría' })
  await expect(row(page, 'E2E Sin categoría')).toBeVisible()
  await expect(row(page, 'E2E Taza de prueba')).toHaveCount(0)

  await page
    .getByLabel('Filtrar por categoría')
    .selectOption({ label: 'E2E Tazas' })
  await expect(row(page, 'E2E Taza de prueba')).toBeVisible()
  await expect(row(page, 'E2E Sin categoría')).toHaveCount(0)

  await page.getByLabel('Buscar productos').fill('zzzz')
  await expect(
    page.getByText('No encontramos productos con esos filtros'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await expect(page.getByLabel('Buscar productos')).toHaveValue('')

  // Interruptores: destacado y visible.
  await page.getByLabel('Buscar productos').fill('E2E Sin categoría')
  const featured = page.getByRole('switch', {
    name: 'Destacado: E2E Sin categoría',
  })
  await expect(featured).toHaveAttribute('aria-checked', 'false')
  await featured.click()
  await expect(featured).toHaveAttribute('aria-checked', 'true')
  const visible = page.getByRole('switch', {
    name: 'Visible en la tienda: E2E Sin categoría',
  })
  await visible.click()
  await expect(visible).toHaveAttribute('aria-checked', 'false')
})

test('editar, avisar al salir con cambios sin guardar, duplicar y eliminar', async ({
  page,
}) => {
  await page.goto('/admin/productos')
  await page.getByLabel('Buscar productos').fill('E2E Taza')
  // Que la búsqueda (300 ms de espera) llegue a la URL antes de tocar nada: si no, su pedido compite con la acción.
  await expect(page).toHaveURL(/q=E2E\+Taza/)
  await page
    .getByRole('link', { name: 'E2E Taza de prueba', exact: true })
    .click()
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue(
    'E2E Taza de prueba',
  )
  // Al editar, el link no cambia solo.
  await fillName(page, 'E2E Taza renombrada')
  await expect(page.getByLabel('Link del producto')).toHaveValue(
    'e2e-taza-de-prueba',
  )

  // Salir con cambios: pregunta; "Seguir editando" se queda.
  await page.getByRole('link', { name: 'Categorías' }).click()
  const dialog = page.getByRole('dialog', { name: '¿Salir sin guardar?' })
  await expect(dialog).toContainText('que todavía no guardaste')
  await dialog.getByRole('button', { name: 'Seguir editando' }).click()
  await expect(page).toHaveURL(/\/admin\/productos\//)
  await page.getByRole('button', { name: 'Quitar la foto 2' }).click()

  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(notice(page)).toContainText(
    'Guardaste los cambios de E2E Taza renombrada',
  )
  await expect(row(page, 'E2E Taza renombrada')).toBeVisible()

  // Duplicar: abre la copia, oculta y con "(copia)".
  await page.getByLabel('Buscar productos').fill('E2E Taza')
  await expect(page).toHaveURL(/q=E2E\+Taza/)
  await page
    .getByRole('button', { name: 'Duplicar E2E Taza renombrada' })
    .click()
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue(
    'E2E Taza renombrada (copia)',
  )
  await expect(
    page.getByRole('switch', { name: 'Visible en la tienda' }),
  ).toHaveAttribute('aria-checked', 'false')
  await page.getByRole('link', { name: 'Cancelar' }).click() // sin cambios: no pregunta
  await expect(page).toHaveURL(/\/admin\/productos$/)

  // Eliminar pide confirmación.
  await page.getByLabel('Buscar productos').fill('E2E Taza')
  await expect(page).toHaveURL(/q=E2E\+Taza/)
  await page
    .getByRole('button', { name: 'Eliminar E2E Taza renombrada (copia)' })
    .click()
  await expect(page.getByRole('dialog')).toContainText('No se puede deshacer')
  await page.getByRole('button', { name: 'Sí, eliminar' }).click()
  await expect(notice(page)).toContainText(
    'Eliminaste el producto E2E Taza renombrada (copia)',
  )
  await expect(row(page, '(copia)')).toHaveCount(0)
})
