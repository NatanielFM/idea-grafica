import type { ComponentProps, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '../../lib/cn'
import { WhatsAppIcon } from './icons'

type Variant = 'tinta' | 'amarillo' | 'contorno' | 'whatsapp'

type ButtonProps = ComponentProps<'button'> & {
  variant?: Variant
  /** 'icon' = círculo de 44px (requiere aria-label). */
  size?: 'default' | 'icon'
  /** Ícono de 18px a la izquierda. La variante whatsapp pone el logo sola. */
  icon?: ReactNode
}

const variants: Record<Variant, string> = {
  tinta: 'bg-tinta text-blanco',
  amarillo: 'bg-amarillo text-tinta',
  contorno: 'bg-blanco text-tinta',
  whatsapp: 'bg-tinta text-blanco',
}

const leadIcon = (icon: ReactNode) =>
  icon && <span className="size-[18px] shrink-0 [&>svg]:size-full">{icon}</span>

const base = cn(
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-pill border-[1.5px] border-tinta text-[15px] leading-none font-extrabold',
  'transition-[box-shadow,translate] duration-150',
)

export default function Button({
  variant = 'tinta',
  size = 'default',
  icon,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  const lead = icon ?? (variant === 'whatsapp' ? <WhatsAppIcon /> : null)
  return (
    <button
      type={type}
      className={cn(
        base,
        // hover: sombra sello + sube 2px; presionado: sin sombra y baja 1px
        'enabled:hover:-translate-x-0.5 enabled:hover:-translate-y-0.5 enabled:hover:shadow-sello',
        'enabled:active:translate-x-px enabled:active:translate-y-px enabled:active:shadow-none',
        'disabled:cursor-not-allowed disabled:opacity-45',
        size === 'icon' ? 'size-11 shrink-0 p-0' : 'px-5 py-3',
        variants[variant],
        className,
      )}
      {...props}
    >
      {leadIcon(lead)}
      {children}
    </button>
  )
}

/** Mismo aspecto que Button pero navega (un <a> no tiene :enabled, por eso el hover va sin ese prefijo). */
export function ButtonLink({
  variant = 'tinta',
  size = 'default',
  icon,
  className,
  children,
  ...props
}: LinkProps & {
  variant?: Variant
  size?: 'default' | 'icon'
  icon?: ReactNode
}) {
  const lead = icon ?? (variant === 'whatsapp' ? <WhatsAppIcon /> : null)
  return (
    <Link
      className={cn(
        base,
        size === 'icon' ? 'size-11 shrink-0 p-0' : 'px-5 py-3',
        'hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-sello',
        'active:translate-x-px active:translate-y-px active:shadow-none',
        variants[variant],
        className,
      )}
      {...props}
    >
      {leadIcon(lead)}
      {children}
    </Link>
  )
}
