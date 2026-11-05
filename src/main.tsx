import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createBrowserRouter } from 'react-router'
import './index.css'
import Layout from './components/layout/Layout'
import QueryBoundary from './components/states/QueryBoundary'
import { queryClient } from './lib/queries'
import CategoryPage from './pages/CategoryPage'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import ProductPage from './pages/ProductPage'

// Solo en desarrollo: en producción Vite reemplaza DEV por false y el chunk no se genera.
const StyleGuidePage = import.meta.env.DEV
  ? lazy(() => import('./pages/StyleGuidePage'))
  : null

// Router "de datos" (createBrowserRouter): hace falta para <ScrollRestoration /> en el Layout.
const router = createBrowserRouter([
  {
    // Si fallan los settings (header, footer, WhatsApp) no hay con qué armar la página: error a pantalla completa.
    element: (
      <QueryBoundary fallback={null} fullPage>
        <Layout />
      </QueryBoundary>
    ),
    children: [
      { index: true, element: <HomePage /> },
      { path: 'categoria/:slug', element: <CategoryPage /> },
      { path: 'producto/:slug', element: <ProductPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  ...(StyleGuidePage
    ? [{ path: '/guia-de-estilo', element: <StyleGuidePage /> }]
    : []),
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
