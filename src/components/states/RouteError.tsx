import Button from '../ui/Button'
import ErrorState from './ErrorState'

// errorElement del router: atrapa lo que se escapa de los QueryBoundary (una parte de la app que no baja porque se
// publicó una versión nueva mientras la pestaña estaba abierta, o un error del propio estado de error). Sin esto,
// React Router muestra su pantalla técnica en inglés. Recargar trae la versión nueva.
const reload = () => window.location.reload()

/** La tienda: el mismo estado de error de siempre, con Reintentar y la salida por WhatsApp. */
export function StoreRouteError() {
  return (
    <div className="grid min-h-dvh place-items-center bg-papel">
      <ErrorState onRetry={reload} />
    </div>
  )
}

/** El panel: versión sobria (DESIGN.md: sin letra manuscrita ni garabatos). */
export function PanelRouteError() {
  return (
    <main className="grid min-h-dvh place-items-center bg-papel p-6">
      <div role="alert" className="max-w-sm space-y-4 text-center">
        <h1 className="text-subheading font-extrabold">
          No pudimos abrir el panel
        </h1>
        <p className="text-balance text-grafito">
          Puede que haya una versión nueva. Recargá la página para seguir.
        </p>
        <Button variant="tinta" onClick={reload}>
          Recargar
        </Button>
      </div>
    </main>
  )
}
