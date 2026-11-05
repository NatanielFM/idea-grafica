import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { friendlyError } from '../../lib/admin-api'
import Button from '../ui/Button'
import { AlertIcon } from '../ui/icons'
import Skeleton, { LoadingStatus } from '../ui/Skeleton'

/** Estado de carga: bloques con la forma del contenido + aviso para el lector de pantalla. */
export function LoadingState({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      <LoadingStatus>Cargando…</LoadingStatus>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-14" />
      ))}
    </div>
  )
}

export function ErrorBox({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-card border-[1.5px] border-error bg-error-suave p-4 text-error"
    >
      <p className="flex items-start gap-2 font-bold">
        <AlertIcon className="mt-0.5 size-5 shrink-0" />
        {message}
      </p>
      {onRetry && (
        <Button variant="contorno" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  )
}

/** Cargando → esqueletos; falló → mensaje simple con Reintentar; listo → `children(data)`. */
export default function QueryState<T>({
  query,
  what,
  children,
}: {
  query: UseQueryResult<T>
  /** Qué se está cargando, para el mensaje de error: "las categorías". */
  what: string
  children: (data: T) => ReactNode
}) {
  if (query.isPending) return <LoadingState />
  if (query.isError)
    return (
      <ErrorBox
        message={friendlyError(query.error, `No pudimos cargar ${what}`)}
        onRetry={() => void query.refetch()}
      />
    )
  return <>{children(query.data)}</>
}
