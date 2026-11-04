import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

type PostItProps = HTMLAttributes<HTMLDivElement> & {
  /** Grados, entre -3 y 3. En la página de producto va 0. */
  rotate?: number
}

export default function PostIt({
  rotate = 0,
  className,
  style,
  ...props
}: PostItProps) {
  const deg = Math.max(-3, Math.min(3, rotate))
  return (
    <div
      className={cn(
        'rounded-postit bg-postit p-4 font-mano text-nota font-bold text-tinta shadow-postit',
        className,
      )}
      style={{ rotate: `${deg}deg`, ...style }}
      {...props}
    />
  )
}
