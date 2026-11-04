import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }

// Visualmente 40px (DESIGN.md); el ::after amplía el área táctil a 44px (CLAUDE.md).
export default function Chip({
  active = false,
  type = 'button',
  className,
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={cn(
        'relative inline-flex h-10 cursor-pointer items-center rounded-pill border-[1.5px] border-tinta px-4 py-2 text-small leading-none font-bold whitespace-nowrap',
        'after:absolute after:inset-x-0 after:-inset-y-0.5 after:content-[""]',
        active
          ? 'bg-tinta text-amarillo'
          : 'bg-blanco text-tinta hover:bg-amarillo-suave',
        className,
      )}
      {...props}
    />
  )
}
