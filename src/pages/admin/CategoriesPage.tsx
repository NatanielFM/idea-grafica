import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  deleteCategory,
  friendlyError,
  reorderCategories,
  updateCategory,
} from '../../lib/admin-api'
import {
  adminCategoriesQuery,
  invalidateCatalog,
  useNotices,
} from '../../lib/admin-queries'
import type { AdminCategory } from '../../shared/admin-schema'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  EditIcon,
} from '../../components/admin/admin-icons'
import CategoryPanel from '../../components/admin/CategoryPanel'
import ConfirmDialog from '../../components/admin/ConfirmDialog'
import DataTable, { type Column } from '../../components/admin/DataTable'
import PageHeader from '../../components/admin/PageHeader'
import QueryState from '../../components/admin/QueryState'
import Toggle from '../../components/admin/Toggle'
import Button from '../../components/ui/Button'
import { PlusIcon, TrashIcon } from '../../components/ui/icons'

// Estado del panel lateral: cerrado, categoría nueva o editando una.
type Panel = { open: false } | { open: true; category: AdminCategory | null }

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`

export default function CategoriesPage() {
  const query = useQuery(adminCategoriesQuery)
  const client = useQueryClient()
  const notices = useNotices()
  const [panel, setPanel] = useState<Panel>({ open: false })
  const [toDelete, setToDelete] = useState<AdminCategory | null>(null)

  // El orden nuevo se ve al instante (optimista); si el servidor falla, vuelve al de antes y avisa.
  const reorder = useMutation({
    mutationFn: reorderCategories,
    onMutate: async (ids: string[]) => {
      await client.cancelQueries(adminCategoriesQuery)
      const before = client.getQueryData(adminCategoriesQuery.queryKey)
      if (before)
        client.setQueryData(
          adminCategoriesQuery.queryKey,
          ids.flatMap((id) => before.find((c) => c.id === id) ?? []),
        )
      return { before }
    },
    onError: (e, _ids, context) => {
      client.setQueryData(adminCategoriesQuery.queryKey, context?.before)
      notices.error(friendlyError(e, 'No pudimos guardar el orden'))
    },
    onSuccess: () => {
      notices.ok('Orden guardado')
    },
    onSettled: () => invalidateCatalog(),
  })

  const toggleVisible = useMutation({
    mutationFn: (c: AdminCategory) =>
      updateCategory(c.id, {
        name: c.name,
        description: c.description,
        isVisible: !c.isVisible,
      }),
    onSuccess: async (saved) => {
      await invalidateCatalog()
      notices.ok(
        saved.isVisible
          ? `${saved.name} ahora se ve en la tienda`
          : `${saved.name} quedó oculta`,
      )
    },
    onError: (e) =>
      notices.error(friendlyError(e, 'No pudimos cambiar la visibilidad')),
  })

  const remove = useMutation({
    mutationFn: (c: AdminCategory) => deleteCategory(c.id),
    onSuccess: async (_result, c) => {
      await invalidateCatalog()
      notices.ok(`Eliminaste la categoría ${c.name}`)
      setToDelete(null)
    },
    onError: (e) => {
      notices.error(friendlyError(e, 'No pudimos eliminar la categoría'))
      setToDelete(null)
    },
  })

  return (
    <>
      <PageHeader title="Categorías">
        <Button
          icon={<PlusIcon />}
          onClick={() => setPanel({ open: true, category: null })}
        >
          Nueva categoría
        </Button>
      </PageHeader>

      <QueryState query={query} what="las categorías">
        {(categories) => {
          const move = (index: number, by: -1 | 1) => {
            const ids = categories.map((c) => c.id)
            ;[ids[index], ids[index + by]] = [ids[index + by], ids[index]]
            reorder.mutate(ids)
          }
          const columns: Column<AdminCategory>[] = [
            {
              key: 'name',
              header: 'Nombre',
              full: true,
              className: 'max-md:pr-11',
              cell: (c) => (
                <>
                  <span className="font-bold">{c.name}</span>
                  {c.isVisible && c.productCount === 0 && (
                    <span className="block text-[13px] text-lapiz">
                      Sin productos: no se ve en la tienda
                    </span>
                  )}
                </>
              ),
            },
            {
              key: 'count',
              header: 'Productos',
              className: 'tabular-nums',
              cell: (c) => c.productCount,
            },
            {
              key: 'visible',
              header: 'Visible',
              cell: (c) => (
                <Toggle
                  checked={c.isVisible}
                  onChange={() => toggleVisible.mutate(c)}
                  label={`Visible en la tienda: ${c.name}`}
                />
              ),
            },
            {
              key: 'actions',
              header: '',
              full: true,
              className: 'md:w-px md:whitespace-nowrap',
              cell: (c) => {
                const index = categories.indexOf(c)
                return (
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="contorno"
                      size="icon"
                      icon={<ArrowUpIcon />}
                      aria-label={`Subir ${c.name}`}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    />
                    <Button
                      variant="contorno"
                      size="icon"
                      icon={<ArrowDownIcon />}
                      aria-label={`Bajar ${c.name}`}
                      disabled={index === categories.length - 1}
                      onClick={() => move(index, 1)}
                    />
                    <Button
                      variant="contorno"
                      size="icon"
                      icon={<EditIcon />}
                      aria-label={`Editar ${c.name}`}
                      onClick={() => setPanel({ open: true, category: c })}
                    />
                    <Button
                      variant="contorno"
                      size="icon"
                      icon={<TrashIcon />}
                      aria-label={`Eliminar ${c.name}`}
                      className="border-error text-error"
                      onClick={() => setToDelete(c)}
                    />
                  </div>
                )
              },
            },
          ]
          return categories.length === 0 ? (
            <p className="rounded-card border border-borde bg-blanco p-6 text-center text-grafito">
              Todavía no hay categorías. Creá la primera con “Nueva categoría”.
            </p>
          ) : (
            <DataTable
              caption="Categorías, en el orden en que se ven en la tienda"
              rows={categories}
              columns={columns}
              getKey={(c) => c.id}
              rowLabel={(c) => c.name}
              onReorder={(ids) => reorder.mutate(ids)}
            />
          )
        }}
      </QueryState>

      <CategoryPanel
        // El key reinicia el formulario al cambiar de categoría.
        key={panel.open ? (panel.category?.id ?? 'new') : 'closed'}
        open={panel.open}
        category={panel.open ? panel.category : null}
        onClose={() => setPanel({ open: false })}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title={`¿Eliminar ${toDelete?.name ?? ''}?`}
        confirmLabel="Sí, eliminar"
        destructive
        busy={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete)}
        onCancel={() => setToDelete(null)}
      >
        <p>
          {toDelete && toDelete.productCount > 0
            ? `Esta categoría tiene ${plural(toDelete.productCount, 'producto', 'productos')}. `
            : 'Esta categoría no tiene productos. '}
          <strong>Los productos no se borran</strong>: solo dejan de estar en
          esta categoría.
        </p>
      </ConfirmDialog>
    </>
  )
}
