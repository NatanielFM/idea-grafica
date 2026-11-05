import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { cn } from '../../lib/cn'
import { meQuery } from '../../lib/admin-queries'
import { settingsQuery } from '../../lib/queries'
import { BombitaIcon } from '../ui/icons'
import {
  BoxIcon,
  ChartIcon,
  GearIcon,
  LogoutIcon,
  StoreIcon,
  TagIcon,
} from './admin-icons'
import './admin.css'
import Toaster from './Toaster'

type Item = {
  label: string
  /** Texto corto de la barra inferior del celular (con 6 ítems en 360 px no entra el largo). */
  short: string
  icon: ReactNode
}

const items = {
  summary: { label: 'Resumen', short: 'Resumen', icon: <ChartIcon /> },
  products: { label: 'Productos', short: 'Productos', icon: <BoxIcon /> },
  categories: { label: 'Categorías', short: 'Categ.', icon: <TagIcon /> },
  settings: { label: 'Configuración', short: 'Config.', icon: <GearIcon /> },
  store: { label: 'Ver la tienda', short: 'Tienda', icon: <StoreIcon /> },
  logout: { label: 'Salir', short: 'Salir', icon: <LogoutIcon /> },
} satisfies Record<string, Item>

function Content({ item }: { item: Item }) {
  return (
    <>
      <span className="size-6 shrink-0 [&>svg]:size-full">{item.icon}</span>
      {/* En celular se ve el texto corto; el lector de pantalla y el escritorio usan el largo */}
      <span aria-hidden="true" className="md:hidden">
        {item.short}
      </span>
      <span className="max-md:sr-only">{item.label}</span>
    </>
  )
}

const itemClass = cn(
  'flex min-h-11 items-center gap-3 text-small font-bold',
  // Celular: ícono arriba y texto abajo, en una barra de 6 columnas iguales.
  'max-md:flex-1 max-md:flex-col max-md:justify-center max-md:gap-0.5 max-md:text-caption',
  'md:rounded-r-input md:px-3 md:py-2 md:hover:bg-amarillo-suave',
)

// Barra de navegación: lateral de 240px en escritorio, fija abajo en celular (DESIGN.md: Panel de administración).
function Nav() {
  const link = ({ isActive }: { isActive: boolean }) =>
    cn(
      itemClass,
      isActive &&
        'bg-amarillo-suave max-md:border-t-[3px] max-md:border-tinta md:border-l-[3px] md:border-tinta',
    )
  const plain = cn(itemClass, 'max-md:border-t-[3px] max-md:border-transparent')
  return (
    <nav
      aria-label="Panel"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-borde bg-blanco md:inset-y-0 md:right-auto md:w-60 md:flex-col md:gap-1 md:border-t-0 md:border-r md:px-3 md:pb-4"
    >
      <Brand className="mb-4 h-16 px-3 max-md:hidden" />
      <NavLink to="/admin/resumen" className={link}>
        <Content item={items.summary} />
      </NavLink>
      <NavLink to="/admin/productos" className={link}>
        <Content item={items.products} />
      </NavLink>
      <NavLink to="/admin/categorias" className={link}>
        <Content item={items.categories} />
      </NavLink>
      <NavLink to="/admin/configuracion" className={link}>
        <Content item={items.settings} />
      </NavLink>
      {/* Abajo de todo en escritorio (mt-auto); en celular siguen en la fila */}
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className={cn(plain, 'md:mt-auto')}
      >
        <Content item={items.store} />
        <span className="sr-only">(se abre en una pestaña nueva)</span>
      </a>
      {/* Access cierra la sesión en esta ruta fija de Cloudflare */}
      <a href="/cdn-cgi/access/logout" className={plain}>
        <Content item={items.logout} />
      </a>
    </nav>
  )
}

// Logo chico (solo en el menú): Bombita + nombre del negocio en Nunito, sin Kaushan.
function Brand({ className }: { className?: string }) {
  const settings = useQuery(settingsQuery)
  return (
    <span className={cn('flex items-center gap-2 font-extrabold', className)}>
      <BombitaIcon className="size-8 shrink-0" />
      <span className="truncate">{settings.data?.businessName}</span>
    </span>
  )
}

// Esqueleto del panel. El logo va chico y solo acá: Bombita + nombre del negocio en Nunito (sin Kaushan).
export default function AdminLayout() {
  const me = useQuery(meQuery)
  return (
    <div data-admin="" className="min-h-dvh bg-papel text-tinta">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-pill bg-tinta px-5 py-3 font-extrabold text-blanco focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Saltar al contenido
      </a>
      <Nav />
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-borde bg-papel px-4 md:justify-end md:pr-8 md:pl-72">
        <Brand className="md:hidden" />
        {/* Quién entró (lo dice Access). Sin él, el panel igual funciona. */}
        {me.data && (
          <p className="min-w-0 truncate text-small text-grafito">
            <span className="max-sm:sr-only">Sesión de </span>
            <span data-testid="admin-email" className="font-bold text-tinta">
              {me.data.email}
            </span>
          </p>
        )}
      </header>
      <main
        id="contenido"
        className="px-4 pt-6 pb-28 md:pr-8 md:pb-10 md:pl-72"
      >
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>
      <Toaster />
    </div>
  )
}
