import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Controller, useForm, useWatch, type Control } from 'react-hook-form'
import { useBlocker, useNavigate, useParams } from 'react-router'
import {
  createProduct,
  friendlyError,
  updateProduct,
} from '../../lib/admin-api'
import {
  emptyProductForm,
  formToInput,
  formToPreview,
  productToForm,
  ProductFormSchema,
  SHORT_DESCRIPTION_MAX,
  type PriceMode,
  type ProductFormValues,
} from '../../lib/admin-product-form'
import {
  adminCategoriesQuery,
  adminProductQuery,
  invalidateCatalog,
  useNotices,
} from '../../lib/admin-queries'
import { ApiRequestError } from '../../lib/api'
import { cn } from '../../lib/cn'
import { formatPrice } from '../../lib/format-price'
import { productUrl } from '../../lib/site'
import type { AdminProduct } from '../../shared/admin-schema'
import { slugify } from '../../shared/slug'
import CategoryPanel from '../../components/admin/CategoryPanel'
import ConfirmDialog from '../../components/admin/ConfirmDialog'
import ImagesField from '../../components/admin/ImagesField'
import PageHeader from '../../components/admin/PageHeader'
import QueryState, { ErrorBox } from '../../components/admin/QueryState'
import Toggle from '../../components/admin/Toggle'
import ProductCard from '../../components/catalog/ProductCard'
import QueryBoundary from '../../components/states/QueryBoundary'
import Button, { ButtonLink } from '../../components/ui/Button'
import Chip from '../../components/ui/Chip'
import Field from '../../components/ui/Field'
import { inputClass } from '../../components/ui/input-class'
import { PlusIcon } from '../../components/ui/icons'
import Skeleton from '../../components/ui/Skeleton'

const PRICE_OPTIONS: { value: PriceMode; label: string }[] = [
  { value: 'fixed', label: 'Precio fijo' },
  { value: 'from', label: 'Desde' },
  { value: 'consult', label: 'Sin precio (a consultar)' },
]

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-card border border-borde bg-blanco p-4 md:p-5">
      <h2 className="text-subheading font-extrabold">{title}</h2>
      {children}
    </section>
  )
}

// /admin/productos/nuevo y /admin/productos/:id: la misma pantalla. Al editar, primero se carga el producto.
export default function ProductFormPage() {
  const { id } = useParams()
  const query = useQuery({ ...adminProductQuery(id ?? ''), enabled: !!id })
  if (!id)
    return (
      <>
        <PageHeader title="Nuevo producto" />
        <ProductForm product={null} />
      </>
    )
  return (
    <>
      <PageHeader title="Editar producto" />
      <QueryState query={query} what="el producto">
        {(product) => <ProductForm key={product.id} product={product} />}
      </QueryState>
    </>
  )
}

function ProductForm({ product }: { product: AdminProduct | null }) {
  const navigate = useNavigate()
  const notices = useNotices()
  const categories = useQuery(adminCategoriesQuery)
  const [newCategoryOpen, setNewCategoryOpen] = useState(false)
  // El link sigue al nombre mientras no se lo toque a mano; al editar, nunca cambia solo.
  const [slugTouched, setSlugTouched] = useState(!!product)
  // Después de guardar se sale sin preguntar, aunque el formulario todavía figure como modificado.
  const leaving = useRef(false)

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(ProductFormSchema),
    defaultValues: product ? productToForm(product) : emptyProductForm,
    mode: 'onTouched',
  })
  const { errors, isDirty } = form.formState

  const save = useMutation({
    mutationFn: (input: ReturnType<typeof formToInput>) =>
      product ? updateProduct(product.id, input) : createProduct(input),
    onSuccess: async (saved) => {
      leaving.current = true
      await invalidateCatalog()
      notices.ok(
        product
          ? `Guardaste los cambios de ${saved.name}`
          : `Creaste el producto ${saved.name}`,
      )
      void navigate('/admin/productos')
    },
    onError: (e) => {
      if (e instanceof ApiRequestError && e.status === 409)
        form.setError('slug', {
          message: 'Ese link ya lo usa otro producto. Probá con otro.',
        })
      else notices.error(friendlyError(e, 'No pudimos guardar el producto'))
    },
  })

  // Aviso al salir con cambios sin guardar: dentro del panel (diálogo) y al cerrar o recargar la pestaña.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty &&
      !leaving.current &&
      currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!isDirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])

  const name = useWatch({ control: form.control, name: 'name' })
  const slug = useWatch({ control: form.control, name: 'slug' })
  const shortDescription = useWatch({
    control: form.control,
    name: 'shortDescription',
  })
  const priceMode = useWatch({ control: form.control, name: 'priceMode' })
  const price = useWatch({ control: form.control, name: 'price' })
  const categoryIds = useWatch({ control: form.control, name: 'categoryIds' })

  const toggleCategory = (categoryId: string) =>
    form.setValue(
      'categoryIds',
      categoryIds.includes(categoryId)
        ? categoryIds.filter((c) => c !== categoryId)
        : [...categoryIds, categoryId],
      { shouldDirty: true, shouldValidate: true },
    )

  const submit = form.handleSubmit(
    (values) => {
      const input = formToInput(values)
      // Un producto nuevo con el link automático deja que el servidor elija uno libre (agrega -2 si ya existe).
      if (!product && !slugTouched) delete input.slug
      save.mutate(input)
    },
    // En un formulario largo el error puede quedar fuera de pantalla: se avisa y se lleva el foco al primero.
    (invalid) => {
      notices.error('Hay campos para revisar: están marcados en rojo.')
      if (Array.isArray(invalid.images)) {
        const at = invalid.images.findIndex((e) => e?.alt)
        if (at >= 0) document.getElementById(`alt-${at}`)?.focus()
      }
    },
  )

  const priceNumber = /^\d+$/.test(price) ? Number(price) : null

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <form noValidate onSubmit={submit} className="space-y-5">
          <Section title="Datos del producto">
            <Field id="p-name" label="Nombre" error={errors.name?.message}>
              <input
                id="p-name"
                autoComplete="off"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'p-name-error' : undefined}
                className={inputClass}
                {...form.register('name', {
                  onChange: (e) => {
                    if (!slugTouched)
                      form.setValue('slug', slugify(e.target.value), {
                        shouldValidate: form.formState.isSubmitted,
                      })
                  },
                })}
              />
            </Field>

            <Field
              id="p-slug"
              label="Link del producto"
              error={errors.slug?.message}
              help={
                product
                  ? 'Si lo cambiás, los links que ya compartiste dejan de funcionar.'
                  : 'Se arma solo con el nombre. Si ya existe uno igual, se le agrega un número.'
              }
            >
              <input
                id="p-slug"
                autoComplete="off"
                autoCapitalize="none"
                aria-invalid={!!errors.slug}
                aria-describedby={errors.slug ? 'p-slug-error' : undefined}
                className={inputClass}
                {...form.register('slug', {
                  onChange: (e) => setSlugTouched(e.target.value !== ''),
                })}
              />
              <p
                data-testid="product-url"
                className="mt-1 text-[13px] break-all text-grafito"
              >
                {productUrl(slug || '…')}
              </p>
            </Field>

            <Field
              id="p-short"
              label="Descripción corta"
              error={errors.shortDescription?.message}
              help="Se ve en la tarjeta del producto."
            >
              <textarea
                id="p-short"
                rows={2}
                aria-invalid={!!errors.shortDescription}
                aria-describedby={
                  errors.shortDescription
                    ? 'p-short-error p-short-count'
                    : 'p-short-count'
                }
                className={inputClass}
                {...form.register('shortDescription')}
              />
              <p
                id="p-short-count"
                data-testid="short-count"
                className={cn(
                  'mt-1 text-right text-[13px] tabular-nums',
                  shortDescription.length > SHORT_DESCRIPTION_MAX
                    ? 'font-bold text-error'
                    : 'text-lapiz',
                )}
              >
                {shortDescription.length} / {SHORT_DESCRIPTION_MAX}
              </p>
            </Field>

            <Field
              id="p-description"
              label="Descripción larga"
              optional
              error={errors.description?.message}
              help="Se ve en la página del producto. Los saltos de línea se respetan."
            >
              <textarea
                id="p-description"
                rows={6}
                aria-invalid={!!errors.description}
                aria-describedby={
                  errors.description ? 'p-description-error' : undefined
                }
                className={inputClass}
                {...form.register('description')}
              />
            </Field>
          </Section>

          <Section title="Precio y cantidad">
            <fieldset>
              <legend className="mb-2 text-small font-bold">
                ¿Cómo se muestra el precio?
              </legend>
              <Controller
                control={form.control}
                name="priceMode"
                render={({ field }) => (
                  <div className="flex flex-wrap gap-2">
                    {PRICE_OPTIONS.map((o) => (
                      <label
                        key={o.value}
                        className={cn(
                          'relative inline-flex min-h-11 cursor-pointer items-center rounded-pill border-[1.5px] border-tinta px-4 text-small font-bold',
                          'has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-amarillo has-[input:focus-visible]:shadow-[var(--focus-ring)]',
                          field.value === o.value
                            ? 'bg-tinta text-amarillo'
                            : 'bg-blanco hover:bg-amarillo-suave',
                        )}
                      >
                        <input
                          type="radio"
                          name="priceMode"
                          value={o.value}
                          checked={field.value === o.value}
                          onChange={() => field.onChange(o.value)}
                          className="sr-only"
                        />
                        {o.label}
                      </label>
                    ))}
                  </div>
                )}
              />
            </fieldset>

            {priceMode === 'consult' ? (
              <p className="text-small text-grafito">
                En la tienda se ve “Precio a consultar”.
              </p>
            ) : (
              <Field
                id="p-price"
                label="Precio en pesos"
                error={errors.price?.message}
                help={
                  priceNumber === null
                    ? 'Solo números, sin puntos ni centavos. Ejemplo: 12000'
                    : `Se ve así: ${priceMode === 'from' ? 'Desde ' : ''}${formatPrice(priceNumber)}`
                }
              >
                <input
                  id="p-price"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  aria-invalid={!!errors.price}
                  aria-describedby={errors.price ? 'p-price-error' : undefined}
                  className={cn(inputClass, 'tabular-nums')}
                  {...form.register('price', {
                    // Se quitan puntos, espacios y letras mientras se escribe (setValue cambia el campo y el formulario).
                    onChange: (e) =>
                      form.setValue(
                        'price',
                        e.target.value.replace(/\D/g, ''),
                        {
                          shouldDirty: true,
                        },
                      ),
                  })}
                />
              </Field>
            )}

            <Field
              id="p-min"
              label="Cantidad mínima"
              error={errors.minQuantity?.message}
              help="Lo mínimo que se puede pedir de este producto."
            >
              <input
                id="p-min"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                aria-invalid={!!errors.minQuantity}
                aria-describedby={
                  errors.minQuantity ? 'p-min-error' : undefined
                }
                className={cn(inputClass, 'max-w-40 tabular-nums')}
                {...form.register('minQuantity', {
                  onChange: (e) =>
                    form.setValue(
                      'minQuantity',
                      e.target.value.replace(/\D/g, ''),
                      { shouldDirty: true },
                    ),
                })}
              />
            </Field>
          </Section>

          <Section title="Categorías">
            {categories.isError ? (
              <ErrorBox
                message={friendlyError(
                  categories.error,
                  'No pudimos cargar las categorías',
                )}
                onRetry={() => void categories.refetch()}
              />
            ) : (
              <div
                role="group"
                aria-label="Categorías del producto"
                className="flex flex-wrap gap-2"
              >
                {categories.data?.map((c) => (
                  <Chip
                    key={c.id}
                    active={categoryIds.includes(c.id)}
                    onClick={() => toggleCategory(c.id)}
                  >
                    {c.name}
                    {!c.isVisible && ' (oculta)'}
                  </Chip>
                ))}
                <Button
                  variant="contorno"
                  className="px-4 py-2 text-small"
                  icon={<PlusIcon />}
                  onClick={() => setNewCategoryOpen(true)}
                >
                  Nueva categoría
                </Button>
              </div>
            )}
            <p className="text-[13px] text-lapiz">
              Podés elegir varias o ninguna.
            </p>
            {errors.categoryIds && (
              <p className="text-small font-bold text-error">
                {errors.categoryIds.message}
              </p>
            )}
          </Section>

          <Section title="Fotos">
            <Controller
              control={form.control}
              name="images"
              render={({ field }) => (
                <ImagesField
                  images={field.value}
                  onChange={(images) => {
                    field.onChange(images)
                    // El orden y los textos se validan al instante: el error aparece al lado de la foto.
                    void form.trigger('images')
                  }}
                  onAdd={(image) =>
                    form.setValue(
                      'images',
                      [...form.getValues('images'), image],
                      { shouldDirty: true },
                    )
                  }
                  altErrors={
                    Array.isArray(errors.images)
                      ? errors.images.map((e) => e?.alt?.message)
                      : []
                  }
                  error={
                    !Array.isArray(errors.images)
                      ? errors.images?.message
                      : undefined
                  }
                />
              )}
            />
          </Section>

          <Section title="En la tienda">
            {(
              [
                [
                  'isVisible',
                  'Visible en la tienda',
                  'Si lo apagás, el producto queda guardado pero nadie lo ve.',
                ],
                [
                  'isFeatured',
                  'Destacado',
                  'Aparece en “Destacados” de la página principal.',
                ],
              ] as const
            ).map(([field, label, help]) => (
              <div
                key={field}
                className="flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-bold">{label}</p>
                  <p className="text-[13px] text-lapiz">{help}</p>
                </div>
                <Controller
                  control={form.control}
                  name={field}
                  render={({ field: f }) => (
                    <Toggle
                      checked={f.value}
                      onChange={f.onChange}
                      label={label}
                    />
                  )}
                />
              </div>
            ))}
          </Section>

          {/* Fijo abajo: en celular queda justo arriba de la barra del menú */}
          <div className="sticky bottom-12 z-10 -mx-4 flex gap-3 border-t border-borde bg-papel px-4 py-3 md:bottom-0 md:mx-0 md:rounded-card md:border">
            <Button
              type="submit"
              className="flex-1 md:flex-none"
              disabled={save.isPending}
            >
              {save.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
            <ButtonLink to="/admin/productos" variant="contorno">
              Cancelar
            </ButtonLink>
          </div>
        </form>

        <aside className="lg:sticky lg:top-20">
          <h2 className="text-subheading font-extrabold">Vista previa</h2>
          <p className="mb-3 text-small text-grafito">
            Así se ve la tarjeta en la tienda.
          </p>
          <Preview control={form.control} />
        </aside>
      </div>

      {/* Fuera del <form>: un formulario dentro de otro no es HTML válido */}
      <CategoryPanel
        key={newCategoryOpen ? 'open' : 'closed'}
        open={newCategoryOpen}
        category={null}
        onClose={() => setNewCategoryOpen(false)}
        onSaved={(c) => {
          if (!categoryIds.includes(c.id)) toggleCategory(c.id)
        }}
      />

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="¿Salir sin guardar?"
        confirmLabel="Salir sin guardar"
        cancelLabel="Seguir editando"
        destructive
        onConfirm={() => blocker.state === 'blocked' && blocker.proceed()}
        onCancel={() => blocker.state === 'blocked' && blocker.reset()}
      >
        <p>
          Hiciste cambios en{' '}
          {name.trim() ? `“${name.trim()}”` : 'este producto'} que todavía no
          guardaste. Si salís ahora, se pierden.
        </p>
      </ConfirmDialog>
    </>
  )
}

// La misma tarjeta de la tienda, sin links ni botones que funcionen (inert), con lo que haya escrito hasta ahora.
function Preview({ control }: { control: Control<ProductFormValues> }) {
  const values = useWatch({ control }) as ProductFormValues
  const product = formToPreview(values)
  return (
    <>
      <div inert className="max-w-xs">
        <QueryBoundary fallback={<Skeleton className="h-96" />}>
          <ProductCard product={product} eager />
        </QueryBoundary>
      </div>
      {!values.isVisible && (
        <p className="mt-3 max-w-xs rounded-input border border-borde bg-blanco p-3 text-small text-grafito">
          Este producto está oculto: no se ve en la tienda.
        </p>
      )}
    </>
  )
}
