import type { ReactNode } from 'react'

type ResaltadorProps = {
  children: ReactNode
  /** Grados, entre -2 y 2. */
  rotate?: number
}

// Trazo de marcador detrás de una palabra: +8% a cada lado, del 35% al 90% de la altura. Una vez por título.
export default function Resaltador({
  children,
  rotate = -1.5,
}: ResaltadorProps) {
  const deg = Math.max(-2, Math.min(2, rotate))
  return (
    <span className="relative isolate inline-block">
      <svg
        aria-hidden="true"
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
        className="absolute -z-10 fill-amarillo motion-safe:animate-resaltar"
        style={{
          left: '-8%',
          width: '116%',
          top: '35%',
          height: '55%',
          rotate: `${deg}deg`,
        }}
      >
        <path d="M1 7 C8 2 22 5 40 3 S78 1 99 4 L98 12 C99 16 92 18 70 17 S28 19 8 17 C2 15 3 11 1 7 Z" />
      </svg>
      {children}
    </span>
  )
}
