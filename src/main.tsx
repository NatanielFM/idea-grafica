import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createBrowserRouter } from 'react-router'
import './index.css'
import Layout from './components/layout/Layout'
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
    element: <Layout />,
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
    {/* Muestra nada mientras resuelven los datos (con el JSON local es instantáneo) */}
    <Suspense fallback={null}>
      <RouterProvider router={router} />
    </Suspense>
  </StrictMode>,
)
