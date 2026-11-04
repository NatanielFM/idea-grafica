import { cn } from '../../lib/cn'
import { BombitaIcon } from '../ui/icons'

type LogoProps = {
  name: string
  /** Para fondos Tinta (footer): texto Amarillo y contorno Papel. */
  inverted?: boolean
}

export default function Logo({ name, inverted = false }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2">
      <BombitaIcon
        className={cn(
          'size-9 shrink-0',
          inverted ? 'text-papel' : 'text-tinta',
        )}
      />
      <span
        className={cn(
          'font-display text-[28px] leading-none whitespace-nowrap',
          inverted ? 'text-amarillo' : 'text-tinta',
        )}
      >
        {name}
      </span>
    </span>
  )
}
