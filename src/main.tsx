import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode, lazy, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createBrowserRouter, redirect } from 'react-router'
import './index.css'
import Layout from './components/layout/Layout'
import QueryBoundary from './components/states/QueryBoundary'
import {
  PanelRouteError,
  StoreRouteError,
} from './components/states/RouteError'
import { queryClient } from './lib/queries'
import CategoryPage from './pages/CategoryPage'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import ProductPage from './pages/ProductPage'

// Solo en desarrollo: en producción Vite reemplaza DEV por false y el chunk no se genera.
const StyleGuidePage = import.meta.env.DEV
  ? lazy(() => import('./pages/StyleGuidePage'))
  : null

// Ruta con carga diferida: el módulo se importa recién al navegar y su export por defecto es la pantalla.
const adminPage =
  (load: () => Promise<{ default: ComponentType }>) => async () => ({
    Component: (await load()).default,
  })

// Router "de datos" (createBrowserRouter): hace falta para <ScrollRestoration /> en el Layout.
const router = createBrowserRouter([
  {
    // Si fallan los settings (header, footer, WhatsApp) no hay con qué armar la página: error a pantalla completa.
    errorElement: <StoreRouteError />,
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
  {
    // El panel: cada pantalla es su propio chunk y se descarga recién al entrar (la tienda no baja nada de esto).
    path: '/admin',
    errorElement: <PanelRouteError />,
    lazy: adminPage(() => import('./components/admin/AdminLayout')),
    children: [
      { index: true, loader: () => redirect('/admin/productos') },
      {
        path: 'resumen',
        lazy: adminPage(() => import('./pages/admin/SummaryPage')),
      },
      {
        path: 'productos',
        lazy: adminPage(() => import('./pages/admin/ProductsPage')),
      },
      {
        path: 'productos/nuevo',
        lazy: adminPage(() => import('./pages/admin/ProductFormPage')),
      },
      {
        path: 'productos/:id',
        lazy: adminPage(() => import('./pages/admin/ProductFormPage')),
      },
      {
        path: 'categorias',
        lazy: adminPage(() => import('./pages/admin/CategoriesPage')),
      },
      {
        path: 'configuracion',
        lazy: adminPage(() => import('./pages/admin/SettingsPage')),
      },
      {
        path: '*',
        lazy: adminPage(() => import('./pages/admin/AdminNotFoundPage')),
      },
    ],
  },
  ...(StyleGuidePage
    ? [{ path: '/guia-de-estilo', element: <StyleGuidePage /> }]
    : []),
])

// El Worker pone una descripción para quien no ejecuta JavaScript (WhatsApp, Facebook); desde acá la maneja
// PageTitle, que React agrega por su cuenta: sin esto quedarían dos.
document.head.querySelector('meta[name="description"]')?.remove()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
