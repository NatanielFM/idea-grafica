import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test'
import { sameOrigin } from './same-origin.ts'

// Categorías del panel contra `npm run dev` (D1 y Access simulados). Cada test crea lo suyo por la API y lo borra
// al final, así no toca los datos de catalog.json que usan los demás tests. Corre en el proyecto "admin" (escritorio).
test.describe.configure({ mode: 'serial' })

type Cat = { id: string; name: string; slug: string; productCount: number }
const created: string[] = []
const listCategories = async (request: APIRequestContext) =>
  (await (await request.get('/api/admin/categories')).json()) as Cat[]
const makeCategory = async (request: APIRequestContext, name: string) => {
  const res = await request.post('/api/admin/categories', {
    data: { name, isVisible: true },
  })
  const category = (await res.json()) as Cat
  created.push(category.id)
  return category
}
// Si una corrida anterior se cortó a la mitad, deja restos con prefijo "E2E": se limpian antes de empezar.
test.beforeAll(async ({ request }) => {
  for (const c of await listCategories(request))
    if (c.name.startsWith('E2E '))
      await request.delete(`/api/admin/categories/${c.id}`, sameOrigin)
})
test.afterAll(async ({ request }) => {
  for (const id of created)
    await request.delete(`/api/admin/categories/${id}`, sameOrigin)
})

const names = async (page: Page) => {
  await page.locator('tbody tr').first().waitFor() // la lista llega de la API
  return page
    .locator('tbody tr td:nth-child(2) span.font-bold')
    .allTextContents()
}
const row = (page: Page, name: string) =>
  page.getByRole('row').filter({ hasText: name })

test('crear: vista previa del link, aviso de éxito y aparece en la lista', async ({
  page,
  request,
}) => {
  await page.goto('/admin/categorias')
  await page.getByRole('button', { name: 'Nueva categoría' }).click()
  const panel = page.getByRole('dialog', { name: 'Nueva categoría' })

  // Nombre vacío: el error aparece al lado del campo y no se guarda.
  await panel.getByRole('button', { name: 'Guardar' }).click()
  await expect(panel.getByText('Poné un nombre')).toBeVisible()

  await panel.getByLabel('Nombre').fill('E2E Día del Niño')
  await expect(panel.getByTestId('category-url')).toHaveText(
    /\/categoria\/e2e-dia-del-nino$/,
  )
  await panel.getByRole('button', { name: 'Guardar' }).click()

  await expect(page.getByTestId('admin-notice')).toContainText(
    'Creaste la categoría E2E Día del Niño',
  )
  await expect(row(page, 'E2E Día del Niño')).toBeVisible()
  expect((await names(page)).at(-1)).toBe('E2E Día del Niño') // al final de la lista
  const mine = (await listCategories(request)).find(
    (c) => c.name === 'E2E Día del Niño',
  )!
  created.push(mine.id)
})

test('subir y bajar con botones, y el orden queda guardado', async ({
  page,
}) => {
  await page.goto('/admin/categorias')
  const before = await names(page)
  const last = before.at(-1)!
  await page.getByRole('button', { name: `Subir ${last}` }).click()
  await expect(page.getByTestId('admin-notice')).toContainText('Orden guardado')
  const after = await names(page)
  expect(after.at(-2)).toBe(last)

  await page.reload()
  expect(await names(page)).toEqual(after)
  await page.getByRole('button', { name: `Bajar ${last}` }).click()
  await expect(page.getByTestId('admin-notice')).toContainText('Orden guardado')
  await page.reload()
  expect(await names(page)).toEqual(before)
  await expect(
    page.getByRole('button', { name: `Subir ${before[0]}` }),
  ).toBeDisabled()
  await expect(
    page.getByRole('button', { name: `Bajar ${last}` }),
  ).toBeDisabled()
})

test('reordenar arrastrando con el mouse y con el teclado', async ({
  page,
}) => {
  await page.goto('/admin/categorias')
  const before = await names(page)
  const last = before.at(-1)!
  const target = before.at(-2)!

  // Mouse: se agarra el asa de la última fila y se suelta sobre la anterior.
  const handle = page.getByRole('button', { name: `Mover ${last}` })
  await handle.scrollIntoViewIfNeeded()
  const over = (await row(page, target).boundingBox())!
  const box = (await handle.boundingBox())!
  const x = box.x + box.width / 2
  await page.mouse.move(x, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(x, box.y + box.height / 2 - 10, { steps: 4 }) // activa el arrastre (6 px)
  await page.mouse.move(x, over.y + over.height / 2, { steps: 15 })
  await page.mouse.up()
  await expect
    .poll(() => names(page))
    .toEqual([...before.slice(0, -2), last, target])
  await expect(page.getByTestId('admin-notice')).toContainText('Orden guardado')

  await page.waitForLoadState('networkidle') // termina de volver a pedir la lista
  // Teclado: Espacio levanta, flecha abajo mueve, Espacio suelta. dnd-kit empieza a escuchar las flechas un
  // instante después de Espacio, así que se deja una pausa corta como la de una persona.
  await page.getByRole('button', { name: `Mover ${last}` }).focus()
  await page.keyboard.press('Space')
  await page.waitForTimeout(250)
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(250)
  await page.keyboard.press('Space')
  await expect.poll(() => names(page)).toEqual(before)
})

test('eliminar pide confirmación y aclara que los productos no se borran', async ({
  page,
  request,
}) => {
  const cat = await makeCategory(request, 'E2E Para borrar')
  await page.goto('/admin/categorias')
  await page.getByRole('button', { name: 'Eliminar E2E Para borrar' }).click()
  const dialog = page.getByRole('dialog', {
    name: '¿Eliminar E2E Para borrar?',
  })
  await expect(dialog).toContainText('no tiene productos')
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await expect(row(page, 'E2E Para borrar')).toBeVisible()

  // Una con productos dice cuántos son (se cancela: no se borra nada).
  const seeded = (await listCategories(request)).find(
    (c) => c.productCount > 1,
  )!
  await page.getByRole('button', { name: `Eliminar ${seeded.name}` }).click()
  await expect(page.getByRole('dialog')).toContainText(
    `tiene ${seeded.productCount} productos`,
  )
  await expect(page.getByRole('dialog')).toContainText(
    'Los productos no se borran',
  )
  await page.getByRole('button', { name: 'Cancelar' }).click()

  await page.getByRole('button', { name: 'Eliminar E2E Para borrar' }).click()
  await page.getByRole('button', { name: 'Sí, eliminar' }).click()
  await expect(page.getByTestId('admin-notice')).toContainText(
    'Eliminaste la categoría E2E Para borrar',
  )
  await expect(row(page, 'E2E Para borrar')).toHaveCount(0)
  created.splice(created.indexOf(cat.id), 1)
})

test('ocultar una categoría actualiza la tienda sin recargar (consultas públicas invalidadas)', async ({
  page,
  request,
}) => {
  const cat = await makeCategory(request, 'E2E Visible')
  await request.post('/api/admin/products', {
    data: { name: 'E2E producto visible', price: 1000, categoryIds: [cat.id] },
  })
  const chips = page.getByRole('group', { name: 'Categorías' })
  const chip = chips.getByRole('button', { name: 'E2E Visible' })
  const toggle = page.getByRole('switch', {
    name: 'Visible en la tienda: E2E Visible',
  })
  // Navegación interna (sin recargar) para conservar el caché de TanStack Query entre la tienda y el panel.
  const goTo = (path: string) =>
    page.evaluate((p) => {
      history.pushState({}, '', p)
      dispatchEvent(new PopStateEvent('popstate'))
    }, path)

  await page.goto('/')
  await expect(chip).toBeVisible()

  await goTo('/admin/categorias')
  await toggle.click()
  await expect(page.getByTestId('admin-notice')).toContainText(
    'E2E Visible quedó oculta',
  )

  await goTo('/')
  await expect(chips.getByRole('button', { name: 'Todos' })).toBeVisible()
  await expect(chip).toHaveCount(0)

  await goTo('/admin/categorias')
  await toggle.click()
  await expect(page.getByTestId('admin-notice')).toContainText('ahora se ve')
  await goTo('/')
  await expect(chip).toBeVisible()

  // Limpieza: se borra el producto de prueba.
  const { items } = (await (
    await request.get('/api/admin/products?q=E2E producto')
  ).json()) as { items: { id: string }[] }
  for (const p of items)
    await request.delete(`/api/admin/products/${p.id}`, sameOrigin)
})

test('editar: cambia el nombre y el link no cambia', async ({
  page,
  request,
}) => {
  const cat = await makeCategory(request, 'E2E Editar')
  await page.goto('/admin/categorias')
  await page.getByRole('button', { name: 'Editar E2E Editar' }).click()
  const panel = page.getByRole('dialog', { name: 'Editar categoría' })
  const url = await panel.getByTestId('category-url').textContent()
  await panel.getByLabel('Nombre').fill('E2E Editada')
  await expect(panel.getByTestId('category-url')).toHaveText(url!)
  await panel.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByTestId('admin-notice')).toContainText(
    'Categoría guardada',
  )
  await expect(row(page, 'E2E Editada')).toBeVisible()
  const saved = (await listCategories(request)).find((c) => c.id === cat.id)!
  expect(saved.slug).toBe('e2e-editar')
})
