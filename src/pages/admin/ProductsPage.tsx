import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import {
  deleteProduct,
  duplicateProduct,
  friendlyError,
  patchProduct,
} from '../../lib/admin-api'
import {
  adminCategoriesQuery,
  adminProductsQuery,
  invalidateCatalog,
  useNotices,
} from '../../lib/admin-queries'
import { formatPrice } from '../../lib/format-price'
import type { AdminProduct } from '../../shared/admin-schema'
import { CopyIcon, EditIcon } from '../../components/admin/admin-icons'
import ConfirmDialog from '../../components/admin/ConfirmDialog'
import DataTable, { type Column } from '../../components/admin/DataTable'
import PageHeader from '../../components/admin/PageHeader'
import QueryState from '../../components/admin/QueryState'
import Toggle from '../../components/admin/Toggle'
import Button, { ButtonLink } from '../../components/ui/Button'
import {
  BombitaIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from '../../components/ui/icons'
import { inputClass } from '../../components/ui/input-class'

const PAGE_SIZE = 20
const NONE = 'none' // valor del filtro "Sin categoría"

const priceText = (p: AdminProduct) =>
  p.price === null
    ? 'A consultar'
    : `${p.priceFrom ? 'Desde ' : ''}${formatPrice(p.price)}`

export default function ProductsPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const navigate = useNavigate()
  const notices = useNotices()
  const [toDelete, setToDelete] = useState<AdminProduct | null>(null)
  // Lo que se está escribiendo; a la lista pasa 300 ms después de dejar de teclear.
  const [text, setText] = useState(q)

  const categories = useQuery(adminCategoriesQuery)
  const query = useQuery({
    ...adminProductsQuery({
      q: q || undefined,
      category: category && category !== NONE ? category : undefined,
      uncategorized: category === NONE ? '1' : undefined,
      page,
      limit: PAGE_SIZE,
    }),
    placeholderData: keepPreviousData, // al buscar, la lista anterior se queda hasta que llega la nueva
  })

  const setFilter = (changes: Record<string, string>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries({ page: '', ...changes }))
          if (value) next.set(key, value)
          else next.delete(key)
        return next
      },
      { replace: true },
    )

  useEffect(() => {
    if (text.trim() === q) return
    const timer = setTimeout(() => setFilter({ q: text.trim() }), 300)
    return () => clearTimeout(timer)
    // `params` en las dependencias: setParams no ve cambios de URL posteriores a su render, así que si cambia
    // otro filtro mientras se espera, el temporizador se rearma con la URL nueva (si no, la pisaría).
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setFilter cambia en cada render
  }, [text, q, params])

  const toggle = useMutation({
    mutationFn: ({
      product,
      field,
    }: {
      product: AdminProduct
      field: 'isVisible' | 'isFeatured'
    }) => patchProduct(product.id, { [field]: !product[field] }),
    onSuccess: async () => {
      await invalidateCatalog()
    },
    onError: (e) =>
      notices.error(friendlyError(e, 'No pudimos guardar el cambio')),
  })

  const duplicate = useMutation({
    mutationFn: (p: AdminProduct) => duplicateProduct(p.id),
    onSuccess: async (copy) => {
      await invalidateCatalog()
      notices.ok(
        `Duplicaste el producto. La copia está oculta hasta que la publiques.`,
      )
      void navigate(`/admin/productos/${copy.id}`)
    },
    onError: (e) =>
      notices.error(friendlyError(e, 'No pudimos duplicar el producto')),
  })

  const remove = useMutation({
    mutationFn: (p: AdminProduct) => deleteProduct(p.id),
    onSuccess: async (_r, p) => {
      await invalidateCatalog()
      notices.ok(`Eliminaste el producto ${p.name}`)
      setToDelete(null)
    },
    onError: (e) => {
      notices.error(friendlyError(e, 'No pudimos eliminar el producto'))
      setToDelete(null)
    },
  })

  const categoryName = new Map(categories.data?.map((c) => [c.id, c.name]))
  const filtered = !!q || !!category

  const columns: Column<AdminProduct>[] = [
    {
      key: 'product',
      header: 'Producto',
      full: true,
      cell: (p) => {
        const image = p.images[0]
        return (
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-media bg-amarillo-suave">
              {image ? (
                <img
                  src={image.thumbUrl ?? image.url}
                  alt={image.alt}
                  className="size-full object-cover"
                />
              ) : (
                <BombitaIcon className="size-6" />
              )}
            </div>
            <Link
              to={`/admin/productos/${p.id}`}
              className="min-w-0 font-bold underline-offset-4 hover:underline"
            >
              {p.name}
            </Link>
          </div>
        )
      },
    },
    {
      key: 'categories',
      header: 'Categorías',
      cell: (p) =>
        p.categoryIds.length === 0 ? (
          <span className="text-lapiz">Sin categoría</span>
        ) : (
          <span className="text-small">
            {p.categoryIds.map((id) => categoryName.get(id) ?? '…').join(', ')}
          </span>
        ),
    },
    {
      key: 'price',
      header: 'Precio',
      className: 'tabular-nums whitespace-nowrap',
      cell: priceText,
    },
    {
      key: 'visible',
      header: 'Visible',
      cell: (p) => (
        <Toggle
          checked={p.isVisible}
          onChange={() => toggle.mutate({ product: p, field: 'isVisible' })}
          label={`Visible en la tienda: ${p.name}`}
        />
      ),
    },
    {
      key: 'featured',
      header: 'Destacado',
      cell: (p) => (
        <Toggle
          checked={p.isFeatured}
          onChange={() => toggle.mutate({ product: p, field: 'isFeatured' })}
          label={`Destacado: ${p.name}`}
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      full: true,
      className: 'md:w-px md:whitespace-nowrap',
      cell: (p) => (
        <div className="flex justify-end gap-1">
          <ButtonLink
            to={`/admin/productos/${p.id}`}
            variant="contorno"
            size="icon"
            icon={<EditIcon />}
            aria-label={`Editar ${p.name}`}
          />
          <Button
            variant="contorno"
            size="icon"
            icon={<CopyIcon />}
            aria-label={`Duplicar ${p.name}`}
            disabled={duplicate.isPending}
            onClick={() => duplicate.mutate(p)}
          />
          <Button
            variant="contorno"
            size="icon"
            icon={<TrashIcon />}
            aria-label={`Eliminar ${p.name}`}
            className="border-error text-error"
            onClick={() => setToDelete(p)}
          />
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Productos">
        <ButtonLink to="/admin/productos/nuevo" icon={<PlusIcon />}>
          Nuevo producto
        </ButtonLink>
      </PageHeader>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-lapiz" />
          <input
            type="search"
            aria-label="Buscar productos"
            placeholder="Buscar por nombre o descripción"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={`${inputClass} pl-11`}
          />
        </div>
        <select
          aria-label="Filtrar por categoría"
          value={category}
          onChange={(e) => setFilter({ category: e.target.value })}
          className={`${inputClass} sm:w-64`}
        >
          <option value="">Todas las categorías</option>
          <option value={NONE}>Sin categoría</option>
          {categories.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <QueryState query={query} what="los productos">
        {({ items, total }) => {
          const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
          return (
            <>
              <p className="mb-2 text-small text-grafito" aria-live="polite">
                {total === 1 ? '1 producto' : `${total} productos`}
                {filtered && ' con esos filtros'}
              </p>
              {items.length === 0 ? (
                <div className="rounded-card border border-borde bg-blanco p-6 text-center">
                  <p className="text-grafito">
                    {filtered
                      ? 'No encontramos productos con esos filtros.'
                      : 'Todavía no cargaste productos. Creá el primero con “Nuevo producto”.'}
                  </p>
                  {filtered && (
                    <Button
                      variant="contorno"
                      className="mt-4"
                      onClick={() => {
                        setText('')
                        setFilter({ q: '', category: '' })
                      }}
                    >
                      Limpiar filtros
                    </Button>
                  )}
                </div>
              ) : (
                <DataTable
                  caption="Productos"
                  rows={items}
                  columns={columns}
                  getKey={(p) => p.id}
                />
              )}
              {pages > 1 && (
                <nav
                  aria-label="Páginas"
                  className="mt-4 flex items-center justify-between gap-3"
                >
                  <Button
                    variant="contorno"
                    disabled={page <= 1}
                    onClick={() => setFilter({ page: String(page - 1) })}
                  >
                    Anterior
                  </Button>
                  <span className="text-small text-grafito">
                    Página {page} de {pages}
                  </span>
                  <Button
                    variant="contorno"
                    disabled={page >= pages}
                    onClick={() => setFilter({ page: String(page + 1) })}
                  >
                    Siguiente
                  </Button>
                </nav>
              )}
            </>
          )
        }}
      </QueryState>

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
          Se borra el producto y sus fotos.{' '}
          <strong>No se puede deshacer.</strong> Si solo querés que no se vea en
          la tienda, apagá “Visible”.
        </p>
      </ConfirmDialog>
    </>
  )
}
