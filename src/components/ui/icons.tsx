import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

// Íconos decorativos: aria-hidden siempre; el nombre accesible lo pone el botón que los contiene.
export function WhatsAppIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  )
}

function StrokeIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    />
  )
}

export function PlusIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M12 5v14M5 12h14" />
    </StrokeIcon>
  )
}

export function MinusIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M5 12h14" />
    </StrokeIcon>
  )
}

export function SearchIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m16.5 16.5 4.5 4.5" />
    </StrokeIcon>
  )
}

export function CloseIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </StrokeIcon>
  )
}

export function BagIcon(props: IconProps) {
  return (
    <StrokeIcon strokeLinejoin="round" {...props}>
      <path d="M5 8h14l-1 12H6Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </StrokeIcon>
  )
}

export function InstagramIcon(props: IconProps) {
  return (
    <StrokeIcon strokeWidth="2" {...props}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </StrokeIcon>
  )
}

// Garabatos de marca (DESIGN.md): trazo de fibra; el color lo da currentColor.
export function HeartDoodle(props: IconProps) {
  return (
    <StrokeIcon
      strokeWidth="2"
      strokeLinejoin="round"
      fill="currentColor"
      {...props}
    >
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
    </StrokeIcon>
  )
}

/** La bombita del logo: contorno currentColor, relleno Amarillo Idea, rayitos alrededor. */
export function BombitaIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path
        className="fill-amarillo"
        d="M18.5 32.5A11 11 0 1 1 29.5 32.5L29 36H19Z"
      />
      <path d="M19.5 40h9M21.5 44h5M24 2.5v4M9.5 8.5l2.8 2.8M38.5 8.5l-2.8 2.8M3.5 22h4M40.5 22h4" />
    </svg>
  )
}

// Más garabatos: siempre decorativos, rotados y con máximo 3 por bloque.
export function RaysDoodle(props: IconProps) {
  return (
    <StrokeIcon strokeWidth="2.2" {...props}>
      <path d="M12 3v6M3.5 8.5l5 3.5M20.5 8.5l-5 3.5" />
    </StrokeIcon>
  )
}

export function SquiggleDoodle(props: IconProps) {
  return (
    <svg
      viewBox="0 0 120 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path
        pathLength={1}
        d="M3 7c8-8 14 6 22-1s14 6 22-1 14 6 22-1 14 6 22-1 14 4 24-1"
      />
    </svg>
  )
}

export function CurvedArrowDoodle(props: IconProps) {
  return (
    <svg
      viewBox="0 0 80 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 30C22 4 52 2 74 22M62 20l12 2-3 12" />
    </svg>
  )
}

export function TrashIcon(props: IconProps) {
  return (
    <StrokeIcon strokeWidth="2" strokeLinejoin="round" {...props}>
      <path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
    </StrokeIcon>
  )
}

export function CheckIcon(props: IconProps) {
  return (
    <StrokeIcon strokeLinejoin="round" {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </StrokeIcon>
  )
}

export function AlertIcon(props: IconProps) {
  return (
    <StrokeIcon strokeWidth="2" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5h.01" />
    </StrokeIcon>
  )
}
