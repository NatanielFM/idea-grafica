import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { friendlyError, saveSettings } from '../../lib/admin-api'
import {
  adminSettingsQuery,
  invalidateCatalog,
  useNotices,
} from '../../lib/admin-queries'
import { buildWhatsAppUrl } from '../../lib/whatsapp'
import {
  MAX_MARQUEE_MESSAGES,
  type Settings,
} from '../../shared/catalog-schema'
import { ArrowDownIcon, ArrowUpIcon } from '../../components/admin/admin-icons'
import HeroPhotoField from '../../components/admin/HeroPhotoField'
import PageHeader from '../../components/admin/PageHeader'
import QueryState from '../../components/admin/QueryState'
import Hero from '../../components/home/Hero'
import Marquee from '../../components/layout/Marquee'
import Button, { ButtonLink } from '../../components/ui/Button'
import Field from '../../components/ui/Field'
import { inputClass } from '../../components/ui/input-class'
import { PlusIcon, TrashIcon, WhatsAppIcon } from '../../components/ui/icons'

// Formato de WhatsApp de wa.me para Argentina: 549 + código de área sin 0 + número sin 15 = 13 dígitos en total.
const FormSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(1, 'Poné el nombre del negocio')
    .max(60, 'Es muy largo: máximo 60 caracteres'),
  tagline: z.string().trim().max(100, 'El lema es muy largo (máximo 100)'),
  whatsappNumber: z
    .string()
    .trim()
    .regex(
      /^549\d{10}$/,
      'Tiene que empezar con 549 y tener 13 números en total: 549, el código de área sin 0 y el número sin 15',
    ),
  instagramUrl: z.url({
    protocol: /^https$/,
    error: 'Pegá el link completo, que empiece con https://',
  }),
  heroTitle: z
    .string()
    .trim()
    .min(1, 'Poné un título para la página principal')
    .max(80, 'Es muy largo: máximo 80 caracteres'),
  heroSubtitle: z
    .string()
    .trim()
    .max(200, 'Es muy largo: máximo 200 caracteres'),
  heroPhoto: z
    .object({
      url: z.string(),
      thumbUrl: z.string(),
      alt: z
        .string()
        .trim()
        .min(1, 'Contá qué se ve en la foto')
        .max(140, 'Es muy largo: máximo 140 caracteres'),
    })
    .optional(),
  marquee: z.array(
    z.object({
      text: z
        .string()
        .trim()
        .min(1, 'Escribí el mensaje o quitá esta línea')
        .max(60, 'Es muy largo: máximo 60 caracteres'),
    }),
  ),
})
type FormValues = z.infer<typeof FormSchema>

const toForm = (s: Settings): FormValues => ({
  ...s,
  marquee: s.marqueeMessages.map((text) => ({ text })),
})
const toSettings = ({ marquee, ...rest }: FormValues): Settings => ({
  ...rest,
  marqueeMessages: marquee.map((m) => m.text),
})

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-card border border-borde bg-blanco p-4 md:p-5">
      <h2 className="text-subheading font-extrabold">{title}</h2>
      {children}
    </section>
  )
}

const iconButton =
  'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-pill border-[1.5px] border-tinta bg-blanco disabled:cursor-not-allowed disabled:opacity-45'

export default function SettingsPage() {
  const query = useQuery(adminSettingsQuery)
  return (
    <>
      <PageHeader title="Configuración" />
      <QueryState query={query} what="la configuración">
        {(settings) => <SettingsForm settings={settings} />}
      </QueryState>
    </>
  )
}

function SettingsForm({ settings }: { settings: Settings }) {
  const notices = useNotices()
  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: toForm(settings),
    mode: 'onTouched',
  })
  const { errors } = form.formState
  const messages = useFieldArray({ control: form.control, name: 'marquee' })
  const values = useWatch({ control: form.control }) as FormValues
  const draft = toSettings({
    ...values,
    marquee: (values.marquee ?? []).filter((m) => m.text.trim()),
  })

  const save = useMutation({
    mutationFn: (s: Settings) => saveSettings(s),
    onSuccess: async (saved) => {
      await invalidateCatalog()
      form.reset(toForm(saved))
      notices.ok('Guardaste la configuración')
    },
    onError: (e) =>
      notices.error(friendlyError(e, 'No pudimos guardar la configuración')),
  })

  const whatsapp = (values.whatsappNumber ?? '').trim()
  const whatsappOk = /^549\d{10}$/.test(whatsapp)

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(
        (v) => save.mutate(toSettings(v)),
        () => notices.error('Hay campos para revisar: están marcados en rojo.'),
      )}
      className="space-y-5"
    >
      <Section title="WhatsApp">
        <Field
          id="s-whatsapp"
          label="Número de WhatsApp"
          error={errors.whatsappNumber?.message}
          help="Formato: 549 + código de área sin 0 + número sin 15. Ejemplo: 5493764123456 (Posadas, 376 4123456)."
        >
          <div className="flex gap-2">
            <input
              id="s-whatsapp"
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={!!errors.whatsappNumber}
              aria-describedby={
                errors.whatsappNumber ? 's-whatsapp-error' : undefined
              }
              className={`${inputClass} tabular-nums`}
              {...form.register('whatsappNumber', {
                // Se aceptan espacios, guiones y "+" al pegar: se queda solo con los números.
                onChange: (e) =>
                  form.setValue(
                    'whatsappNumber',
                    e.target.value.replace(/\D/g, ''),
                    { shouldDirty: true },
                  ),
              })}
            />
            {/* Abre wa.me con el número escrito para comprobar que es el correcto, sin enviar nada */}
            {whatsappOk ? (
              <ButtonLink
                to={buildWhatsAppUrl(
                  whatsapp,
                  `Hola, esto es una prueba desde el panel de ${draft.businessName}.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                variant="contorno"
                icon={<WhatsAppIcon />}
              >
                Probar
                <span className="sr-only">
                  {' '}
                  (se abre WhatsApp en una pestaña nueva)
                </span>
              </ButtonLink>
            ) : (
              // Con el número incompleto no hay a dónde ir: un botón apagado, no un link roto.
              <Button variant="contorno" icon={<WhatsAppIcon />} disabled>
                Probar
              </Button>
            )}
          </div>
        </Field>
      </Section>

      <Section title="El negocio">
        <Field
          id="s-name"
          label="Nombre del negocio"
          error={errors.businessName?.message}
        >
          <input
            id="s-name"
            autoComplete="off"
            aria-invalid={!!errors.businessName}
            aria-describedby={errors.businessName ? 's-name-error' : undefined}
            className={inputClass}
            {...form.register('businessName')}
          />
        </Field>
        <Field
          id="s-tagline"
          label="Lema"
          optional
          error={errors.tagline?.message}
        >
          <input
            id="s-tagline"
            autoComplete="off"
            aria-invalid={!!errors.tagline}
            aria-describedby={errors.tagline ? 's-tagline-error' : undefined}
            className={inputClass}
            {...form.register('tagline')}
          />
        </Field>
        <Field
          id="s-instagram"
          label="Instagram"
          error={errors.instagramUrl?.message}
          help="El link de tu perfil. Ejemplo: https://www.instagram.com/tu_usuario/"
        >
          <input
            id="s-instagram"
            type="url"
            autoComplete="off"
            autoCapitalize="none"
            aria-invalid={!!errors.instagramUrl}
            aria-describedby={
              errors.instagramUrl ? 's-instagram-error' : undefined
            }
            className={inputClass}
            {...form.register('instagramUrl')}
          />
        </Field>
      </Section>

      <Section title="Página principal">
        <Field
          id="s-hero-title"
          label="Título"
          error={errors.heroTitle?.message}
          help="La última palabra se resalta en amarillo."
        >
          <input
            id="s-hero-title"
            autoComplete="off"
            aria-invalid={!!errors.heroTitle}
            aria-describedby={
              errors.heroTitle ? 's-hero-title-error' : undefined
            }
            className={inputClass}
            {...form.register('heroTitle')}
          />
        </Field>
        <Field
          id="s-hero-subtitle"
          label="Subtítulo"
          optional
          error={errors.heroSubtitle?.message}
        >
          <textarea
            id="s-hero-subtitle"
            rows={3}
            className={inputClass}
            {...form.register('heroSubtitle')}
          />
        </Field>
        {/* Controlado a mano (no register): el objeto entero aparece o desaparece con la foto */}
        <HeroPhotoField
          value={values.heroPhoto}
          altError={errors.heroPhoto?.alt?.message}
          onChange={(photo) =>
            form.setValue('heroPhoto', photo, {
              shouldDirty: true,
              shouldValidate: form.formState.isSubmitted,
            })
          }
        />
      </Section>

      <Section title="Cinta de avisos">
        <p className="text-small text-grafito">
          Los mensajes que pasan arriba de todo en la tienda.
        </p>
        <ul className="space-y-3">
          {messages.fields.map((item, i) => (
            <li key={item.id}>
              <div className="flex flex-wrap items-start gap-2">
                <div className="min-w-0 basis-full sm:flex-1 sm:basis-56">
                  <input
                    aria-label={`Mensaje ${i + 1}`}
                    autoComplete="off"
                    aria-invalid={!!errors.marquee?.[i]?.text}
                    aria-describedby={
                      errors.marquee?.[i]?.text ? `s-msg-${i}-error` : undefined
                    }
                    className={inputClass}
                    {...form.register(`marquee.${i}.text`)}
                  />
                  {errors.marquee?.[i]?.text && (
                    <p
                      id={`s-msg-${i}-error`}
                      className="mt-1.5 text-small font-bold text-error"
                    >
                      {errors.marquee[i].text.message}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  className={iconButton}
                  aria-label={`Subir el mensaje ${i + 1}`}
                  disabled={i === 0}
                  onClick={() => messages.swap(i, i - 1)}
                >
                  <ArrowUpIcon className="size-5" />
                </button>
                <button
                  type="button"
                  className={iconButton}
                  aria-label={`Bajar el mensaje ${i + 1}`}
                  disabled={i === messages.fields.length - 1}
                  onClick={() => messages.swap(i, i + 1)}
                >
                  <ArrowDownIcon className="size-5" />
                </button>
                <button
                  type="button"
                  className={`${iconButton} border-error text-error`}
                  aria-label={`Borrar el mensaje ${i + 1}`}
                  onClick={() => messages.remove(i)}
                >
                  <TrashIcon className="size-5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
        <Button
          variant="contorno"
          icon={<PlusIcon />}
          disabled={messages.fields.length >= MAX_MARQUEE_MESSAGES}
          onClick={() => messages.append({ text: '' })}
        >
          Agregar mensaje
        </Button>
      </Section>

      <Section title="Vista previa">
        <p className="text-small text-grafito">
          Así se ven la cinta y la página principal con lo que escribiste, antes
          de guardar.
        </p>
        <div
          inert
          data-testid="settings-preview"
          className="overflow-hidden rounded-card border border-borde"
        >
          <Marquee messages={draft.marqueeMessages} />
          {/* zoom reduce todo a la mitad para que entre el hero de escritorio en el panel */}
          <div className="bg-papel [zoom:0.5]">
            <Hero settings={draft} />
          </div>
        </div>
      </Section>

      <div className="sticky bottom-12 z-10 -mx-4 flex gap-3 border-t border-borde bg-papel px-4 py-3 md:bottom-0 md:mx-0 md:rounded-card md:border">
        <Button
          type="submit"
          className="flex-1 md:flex-none"
          disabled={save.isPending}
        >
          {save.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
        <Button
          variant="contorno"
          disabled={!form.formState.isDirty || save.isPending}
          onClick={() => form.reset(toForm(settings))}
        >
          Descartar cambios
        </Button>
      </div>
    </form>
  )
}
