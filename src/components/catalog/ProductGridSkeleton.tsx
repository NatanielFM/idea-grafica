import Skeleton, { LoadingStatus } from '../ui/Skeleton'

// Misma grilla y misma tarjeta que ProductGrid (imagen 1:1, dos líneas de texto, píldora de precio y botones):
// al llegar los datos nada se mueve.
export default function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <>
      <LoadingStatus>Cargando productos…</LoadingStatus>
      <ul
        aria-hidden="true"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5"
      >
        {Array.from({ length: count }, (_, i) => (
          <li
            key={i}
            className="flex flex-col rounded-card border-[1.5px] border-borde bg-blanco p-3 lg:p-4"
          >
            <Skeleton className="aspect-square w-full" />
            <Skeleton className="mt-3 h-5 w-4/5" />
            <Skeleton className="mt-2 h-4 w-3/5" />
            <Skeleton className="mt-4 h-6 w-24 rounded-pill" />
            <div className="mt-3 flex gap-2">
              <Skeleton className="h-11 flex-1 rounded-pill" />
              <Skeleton className="size-11 rounded-pill" />
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
