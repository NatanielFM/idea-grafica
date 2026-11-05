import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { z } from 'zod'
import {
  createCategory,
  friendlyError,
  updateCategory,
} from '../../lib/admin-api'
import { invalidateCatalog, useNotices } from '../../lib/admin-queries'
import { categoryUrl } from '../../lib/site'
import {
  CategoryInputSchema,
  type AdminCategory,
} from '../../shared/admin-schema'
import { slugify } from '../../shared/slug'
import Button from '../ui/Button'
import Field from '../ui/Field'
import { inputClass } from '../ui/input-class'
import Modal from './Modal'
import Toggle from './Toggle'

type FormInput = z.input<typeof CategoryInputSchema>

type CategoryPanelProps = {
  open: boolean
  /** null = categoría nueva. */
  category: AdminCategory | null
  onClose: () => void
  /** Con la categoría ya guardada (la pantalla de productos la deja elegida). */
  onSaved?: (category: AdminCategory) => void
}

// Panel lateral para crear y editar (DESIGN.md: crear y editar sin salir de la lista).
export default function CategoryPanel({
  open,
  category,
  onClose,
  onSaved,
}: CategoryPanelProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      variant="side"
      title={category ? 'Editar categoría' : 'Nueva categoría'}
    >
      <CategoryForm category={category} onClose={onClose} onSaved={onSaved} />
    </Modal>
  )
}

function CategoryForm({
  category,
  onClose,
  onSaved,
}: Pick<CategoryPanelProps, 'category' | 'onClose' | 'onSaved'>) {
  const notices = useNotices()
  const form = useForm<
    FormInput,
    unknown,
    z.output<typeof CategoryInputSchema>
  >({
    resolver: zodResolver(CategoryInputSchema),
    defaultValues: {
      name: category?.name ?? '',
      description: category?.description ?? '',
      isVisible: category?.isVisible ?? true,
    },
    mode: 'onTouched',
  })
  const { errors } = form.formState
  const name = useWatch({ control: form.control, name: 'name' })

  const save = useMutation({
    mutationFn: (input: z.output<typeof CategoryInputSchema>) =>
      category ? updateCategory(category.id, input) : createCategory(input),
    onSuccess: async (saved) => {
      await invalidateCatalog()
      notices.ok(
        category ? 'Categoría guardada' : `Creaste la categoría ${saved.name}`,
      )
      onSaved?.(saved)
      onClose()
    },
    onError: (e) =>
      notices.error(friendlyError(e, 'No pudimos guardar la categoría')),
  })

  // Al renombrar, el link no cambia (así no se rompen los ya compartidos); una nueva lo arma con el nombre.
  const slug = category?.slug ?? (slugify(name ?? '') || 'categoria')

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
      className="flex flex-1 flex-col"
    >
      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        <Field id="cat-name" label="Nombre" error={errors.name?.message}>
          <input
            id="cat-name"
            autoComplete="off"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'cat-name-error' : undefined}
            className={inputClass}
            {...form.register('name')}
          />
        </Field>

        <Field
          id="cat-description"
          label="Descripción"
          optional
          help="Se ve arriba de los productos de la categoría."
        >
          <textarea
            id="cat-description"
            rows={3}
            className={inputClass}
            {...form.register('description')}
          />
        </Field>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-bold">Visible en la tienda</p>
            <p className="text-[13px] text-lapiz">
              Una categoría sin productos visibles no aparece, aunque esté
              activada.
            </p>
          </div>
          <Controller
            control={form.control}
            name="isVisible"
            render={({ field }) => (
              <Toggle
                checked={!!field.value}
                onChange={field.onChange}
                label="Visible en la tienda"
              />
            )}
          />
        </div>

        <div className="rounded-input border border-borde bg-blanco p-3">
          <p className="text-label font-extrabold tracking-label text-grafito uppercase">
            Así queda el link
          </p>
          <p data-testid="category-url" className="mt-1 text-small break-all">
            {categoryUrl(slug)}
          </p>
          {category && (
            <p className="mt-1 text-[13px] text-lapiz">
              Al cambiar el nombre, el link no cambia.
            </p>
          )}
        </div>
      </div>

      <div className="flex gap-3 border-t border-borde p-5">
        <Button type="submit" className="flex-1" disabled={save.isPending}>
          {save.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
        <Button variant="contorno" onClick={onClose} disabled={save.isPending}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
