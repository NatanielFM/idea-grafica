import type { ButtonHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '../../lib/cn'

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }

// Visualmente 40px (DESIGN.md); el ::after amplía el área táctil a 44px (CLAUDE.md).
const chipClass = (active: boolean) =>
  cn(
    'relative inline-flex h-10 cursor-pointer items-center rounded-pill border-[1.5px] border-tinta px-4 py-2 text-small leading-none font-bold whitespace-nowrap transition-colors duration-150',
    'after:absolute after:inset-x-0 after:-inset-y-0.5 after:content-[""]',
    active
      ? 'bg-tinta text-amarillo'
      : 'bg-blanco text-tinta hover:bg-amarillo-suave',
  )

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
      className={cn(chipClass(active), className)}
      {...props}
    />
  )
}

/** Chip que navega (categorías de un producto): mismo aspecto, pero es un link. */
export function ChipLink({ className, ...props }: LinkProps) {
  return <Link className={cn(chipClass(false), className)} {...props} />
}
