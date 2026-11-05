import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useRef, useState } from 'react'
import { friendlyError } from '../../lib/admin-api'
import { useNotices } from '../../lib/admin-queries'
import { ApiRequestError } from '../../lib/api'
import { uploadImage } from '../../lib/upload-image'
import { MAX_PRODUCT_IMAGES } from '../../shared/admin-schema'
import type { ProductFormValues } from '../../lib/admin-product-form'
import { cn } from '../../lib/cn'
import Field from '../ui/Field'
import { inputClass } from '../ui/input-class'
import { TrashIcon } from '../ui/icons'
import { ArrowUpIcon, GripIcon, StarIcon, UploadIcon } from './admin-icons'
import { dndAccessibility } from './dnd'

type Image = ProductFormValues['images'][number]

type ImagesFieldProps = {
  images: Image[]
  /** Reemplaza la lista entera (reordenar, quitar, escribir un texto alternativo). */
  onChange: (images: Image[]) => void
  /** Agrega al final, partiendo de la lista más reciente (las subidas terminan en momentos distintos). */
  onAdd: (image: Image) => void
  /** Mensaje de error del texto alternativo de cada foto, por posición. */
  altErrors: (string | undefined)[]
  /** Error general del campo (por ejemplo, demasiadas fotos). */
  error?: string
}

const buttonClass =
  'inline-flex size-11 cursor-pointer items-center justify-center rounded-pill border-[1.5px] border-tinta bg-blanco disabled:cursor-not-allowed disabled:opacity-45'

function Tile({
  image,
  index,
  total,
  error,
  onAlt,
  onMove,
  onMakeMain,
  onRemove,
}: {
  image: Image
  index: number
  total: number
  error?: string
  onAlt: (alt: string) => void
  onMove: (by: -1 | 1) => void
  onMakeMain: () => void
  onRemove: () => void
}) {
  const label = `foto ${index + 1}`
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: image.url, data: { label } })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'relative flex flex-col gap-2 rounded-card border border-borde bg-blanco p-2',
        isDragging && 'z-10 bg-amarillo-suave',
      )}
    >
      <div className="relative">
        <img
          src={image.thumbUrl ?? image.url}
          alt={image.alt || `Foto ${index + 1} sin descripción`}
          className="aspect-square w-full rounded-media bg-amarillo-suave object-cover"
        />
        {index === 0 && (
          <span className="absolute top-2 left-2 rounded-pill border-[1.5px] border-tinta bg-postit px-2.5 py-0.5 text-caption font-extrabold">
            Principal
          </span>
        )}
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Arrastrar la ${label}`}
          className={cn(
            buttonClass,
            'absolute top-1 right-1 cursor-grab touch-none active:cursor-grabbing',
          )}
        >
          <GripIcon className="size-5" />
        </button>
      </div>

      <Field id={`alt-${index}`} label="Texto alternativo" error={error}>
        <input
          id={`alt-${index}`}
          value={image.alt}
          onChange={(e) => onAlt(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? `alt-${index}-error` : undefined}
          placeholder="Ej.: Tarjeta dorada con moño"
          autoComplete="off"
          className={inputClass}
        />
      </Field>

      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          className={buttonClass}
          aria-label={`Mover la ${label} antes`}
          disabled={index === 0}
          onClick={() => onMove(-1)}
        >
          <ArrowUpIcon className="size-5 -rotate-90" />
        </button>
        <button
          type="button"
          className={buttonClass}
          aria-label={`Mover la ${label} después`}
          disabled={index === total - 1}
          onClick={() => onMove(1)}
        >
          <ArrowUpIcon className="size-5 rotate-90" />
        </button>
        <button
          type="button"
          className={buttonClass}
          aria-label={`Hacer principal la ${label}`}
          disabled={index === 0}
          onClick={onMakeMain}
        >
          <StarIcon className="size-5" />
        </button>
        <button
          type="button"
          className={cn(buttonClass, 'ml-auto border-error text-error')}
          aria-label={`Quitar la ${label}`}
          onClick={onRemove}
        >
          <TrashIcon className="size-5" />
        </button>
      </div>
    </li>
  )
}

// Fotos del producto (DESIGN.md: zona de carga de fotos). Se achican y suben a R2 apenas se eligen; la primera
// de la lista es la principal. Cada foto lleva su texto alternativo (obligatorio, para accesibilidad).
export default function ImagesField({
  images,
  onChange,
  onAdd,
  altErrors,
  error,
}: ImagesFieldProps) {
  const notices = useNotices()
  const [uploading, setUploading] = useState(0)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )
  const room = MAX_PRODUCT_IMAGES - images.length - uploading

  async function upload(files: File[]) {
    const photos = files.filter((f) => f.type.startsWith('image/'))
    if (photos.length < files.length)
      notices.error('Solo se pueden subir fotos (JPG, PNG o WebP).')
    const accepted = photos.slice(0, Math.max(room, 0))
    if (accepted.length < photos.length)
      notices.error(
        `Podés subir hasta ${MAX_PRODUCT_IMAGES} fotos por producto.`,
      )
    setUploading((n) => n + accepted.length)
    // De a una: las fotos del celular son pesadas y así no se junta todo en memoria.
    for (const file of accepted) {
      try {
        const { url, thumbUrl, r2Key } = await uploadImage(file)
        onAdd({ url, thumbUrl, r2Key, alt: '', sortOrder: 0 })
      } catch (e) {
        notices.error(
          e instanceof ApiRequestError
            ? friendlyError(e, 'No pudimos subir la foto')
            : `No pudimos leer ${file.name}. Probá con una foto JPG, PNG o WebP.`,
        )
      } finally {
        setUploading((n) => n - 1)
      }
    }
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const urls = images.map((i) => i.url)
    onChange(
      arrayMove(
        images,
        urls.indexOf(String(active.id)),
        urls.indexOf(String(over.id)),
      ),
    )
  }

  const move = (from: number, to: number) =>
    onChange(arrayMove(images, from, to))

  return (
    <div>
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          void upload([...e.dataTransfer.files])
        }}
        className={cn(
          'flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-tinta p-5 text-center',
          'has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-amarillo has-[input:focus-visible]:shadow-[var(--focus-ring)]',
          dragging ? 'bg-amarillo-suave' : 'bg-blanco',
          room <= 0 && 'cursor-not-allowed opacity-45',
        )}
      >
        <UploadIcon className="size-8" />
        <span className="font-bold">
          Arrastrá las fotos o tocá para elegirlas
        </span>
        <span className="text-small text-lapiz">
          Hasta {MAX_PRODUCT_IMAGES} fotos. Se achican solas antes de subirlas.
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          disabled={room <= 0}
          aria-label="Elegir fotos del producto"
          className="sr-only"
          onChange={(e) => {
            void upload([...(e.target.files ?? [])])
            e.target.value = '' // permite volver a elegir la misma foto
          }}
        />
      </label>

      {uploading > 0 && (
        <p role="status" className="mt-2 text-small font-bold text-grafito">
          Subiendo {uploading} {uploading === 1 ? 'foto' : 'fotos'}…
        </p>
      )}
      {error && <p className="mt-2 text-small font-bold text-error">{error}</p>}

      {images.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
          accessibility={dndAccessibility}
        >
          <SortableContext
            items={images.map((i) => i.url)}
            strategy={rectSortingStrategy}
          >
            <ul className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
              {images.map((image, i) => (
                <Tile
                  key={image.url}
                  image={image}
                  index={i}
                  total={images.length}
                  error={altErrors[i]}
                  onAlt={(alt) =>
                    onChange(
                      images.map((x, j) => (j === i ? { ...x, alt } : x)),
                    )
                  }
                  onMove={(by) => move(i, i + by)}
                  onMakeMain={() => move(i, 0)}
                  onRemove={() => onChange(images.filter((_, j) => j !== i))}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </div>
  )
}
