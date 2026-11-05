import { QueryErrorResetBoundary } from '@tanstack/react-query'
import { Component, Suspense, type ReactNode } from 'react'
import ErrorState from './ErrorState'

type ErrorBoundaryProps = {
  children: ReactNode
  onReset: () => void
  /** Cuando cambia (por ejemplo, la ruta), el error se descarta y se vuelve a intentar. */
  resetKey?: string
  fullPage?: boolean
}

// React solo atrapa errores de render con una clase (no hay equivalente con hooks). Es como un try/catch alrededor de los hijos.
class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidUpdate(prev: ErrorBoundaryProps) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey)
      this.setState({ failed: false })
  }

  retry = () => {
    this.props.onReset() // le avisa a TanStack Query que vuelva a pedir lo que falló
    this.setState({ failed: false })
  }

  render() {
    if (!this.state.failed) return this.props.children
    const error = <ErrorState onRetry={this.retry} />
    return this.props.fullPage ? (
      <div className="grid min-h-dvh place-items-center bg-papel">{error}</div>
    ) : (
      error
    )
  }
}

type QueryBoundaryProps = {
  children: ReactNode
  /** Esqueleto mientras cargan los datos. */
  fallback: ReactNode
  resetKey?: string
  /** El error ocupa toda la pantalla (para lo que está por encima del Layout). */
  fullPage?: boolean
}

/**
 * Las pantallas piden datos con useSuspenseQuery: mientras cargan, React muestra `fallback`; si el pedido falla,
 * muestra el estado de error con Reintentar. Cada sección con su propio QueryBoundary carga y falla por separado.
 */
export default function QueryBoundary({
  children,
  fallback,
  resetKey,
  fullPage,
}: QueryBoundaryProps) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary onReset={reset} resetKey={resetKey} fullPage={fullPage}>
          <Suspense fallback={fallback}>{children}</Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  )
}
