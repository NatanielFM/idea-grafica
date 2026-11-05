import { useState } from 'react'
import { friendlyError } from '../../lib/admin-api'
import { useNotices } from '../../lib/admin-queries'
import { ApiRequestError } from '../../lib/api'
import { cn } from '../../lib/cn'
import { uploadImage } from '../../lib/upload-image'
import type { HeroPhoto } from '../../shared/catalog-schema'
import Button from '../ui/Button'
import Field from '../ui/Field'
import { inputClass } from '../ui/input-class'
import { TrashIcon } from '../ui/icons'
import { UploadIcon } from './admin-icons'

type HeroPhotoFieldProps = {
  /** Mientras no tenga texto alternativo, alt puede venir vacío: lo frena la validación del formulario. */
  value: HeroPhoto | undefined
  onChange: (photo: HeroPhoto | undefined) => void
  altError?: string
}

// Una sola foto: se sube a R2 al elegirla y se guarda con el resto de la configuración.
export default function HeroPhotoField({
  value,
  onChange,
  altError,
}: HeroPhotoFieldProps) {
  const notices = useNotices()
  const [uploading, setUploading] = useState(false)

  async function upload(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      notices.error('Solo se pueden subir fotos (JPG, PNG o WebP).')
      return
    }
    setUploading(true)
    try {
      const { url, thumbUrl } = await uploadImage(file)
      // Al cambiar la foto se conserva la descripción: la dueña decide si sigue sirviendo.
      onChange({ url, thumbUrl, alt: value?.alt ?? '' })
    } catch (e) {
      notices.error(
        e instanceof ApiRequestError
          ? friendlyError(e, 'No pudimos subir la foto')
          : `No pudimos leer ${file.name}. Probá con una foto JPG, PNG o WebP.`,
      )
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-3">
      <p className="mb-1 text-small font-bold">Foto de la polaroid</p>
      <div className="flex flex-wrap items-center gap-3">
        {value && (
          <img
            src={value.thumbUrl}
            alt=""
            className="size-24 rounded-media bg-amarillo-suave object-cover"
          />
        )}
        <label
          className={cn(
            'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-pill border-[1.5px] border-tinta bg-blanco px-5 font-extrabold',
            'has-[input:focus-visible]:shadow-[var(--focus-ring)] has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-amarillo',
            uploading && 'cursor-wait opacity-45',
          )}
        >
          <UploadIcon className="size-5" />
          {uploading ? 'Subiendo…' : value ? 'Cambiar foto' : 'Elegir foto'}
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            className="sr-only"
            onChange={(e) => {
              void upload(e.target.files?.[0])
              e.target.value = '' // permite volver a elegir la misma foto
            }}
          />
        </label>
        {value && (
          <Button
            variant="contorno"
            icon={<TrashIcon />}
            onClick={() => onChange(undefined)}
          >
            Quitar foto
          </Button>
        )}
      </div>
      <p className="text-[13px] text-lapiz">
        Va debajo del post-it de la página principal. Sin foto, la polaroid
        muestra la bombita.
      </p>
      {value && (
        <Field
          id="s-hero-photo-alt"
          label="Qué se ve en la foto"
          error={altError}
          help="Para quienes no pueden ver la imagen. Ej.: Mesa de trabajo con tarjetas y bolsas personalizadas."
        >
          <input
            id="s-hero-photo-alt"
            value={value.alt}
            onChange={(e) => onChange({ ...value, alt: e.target.value })}
            aria-invalid={!!altError}
            aria-describedby={altError ? 's-hero-photo-alt-error' : undefined}
            autoComplete="off"
            className={inputClass}
          />
        </Field>
      )}
    </div>
  )
}
