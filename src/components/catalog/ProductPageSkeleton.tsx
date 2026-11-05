import Skeleton, { LoadingStatus } from '../ui/Skeleton'

// Misma estructura que ProductPage: migas, galería 1:1 + miniaturas, y a la derecha nombre, precio, texto y botones.
export default function ProductPageSkeleton() {
  return (
    <div className="mx-auto max-w-page px-4 py-6 md:px-6 lg:px-8 lg:py-10">
      <LoadingStatus>Cargando producto…</LoadingStatus>
      <div aria-hidden="true">
        <Skeleton className="h-5 w-40" />
        <div className="mt-6 grid gap-8 md:grid-cols-[55fr_45fr] lg:gap-12">
          <div>
            <Skeleton className="aspect-square w-full" />
            <div className="mt-3 flex gap-2">
              <Skeleton className="size-16" />
              <Skeleton className="size-16" />
              <Skeleton className="size-16" />
            </div>
          </div>
          <div>
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="mt-4 h-7 w-32 rounded-pill" />
            <div className="mt-4 flex gap-2">
              <Skeleton className="h-10 w-28 rounded-pill" />
              <Skeleton className="h-10 w-24 rounded-pill" />
            </div>
            <Skeleton className="mt-6 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
            <Skeleton className="mt-8 h-11 w-full rounded-pill sm:max-w-sm" />
            <Skeleton className="mt-4 h-11 w-full rounded-pill sm:max-w-sm" />
          </div>
        </div>
      </div>
    </div>
  )
}
