import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useSettings } from '../../lib/use-whatsapp'
import AddedToast from '../cart/AddedToast'
import CartDrawer from '../cart/CartDrawer'
import QueryBoundary from '../states/QueryBoundary'
import Footer from './Footer'
import Header from './Header'
import Marquee from './Marquee'
import WhatsAppFab from './WhatsAppFab'

// Esqueleto común de las páginas públicas (como un layout de Thymeleaf): cada ruta se dibuja en <Outlet />.
export default function Layout() {
  const settings = useSettings()
  const { pathname } = useLocation()
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-pill bg-tinta px-5 py-3 font-extrabold text-blanco focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Saltar al contenido
      </a>
      <Marquee messages={settings.marqueeMessages} />
      <Header businessName={settings.businessName} />
      <main id="contenido" className="flex-1">
        {/* Cada página pone sus esqueletos; esto atrapa lo que no tenga y descarta el error al cambiar de página */}
        <QueryBoundary fallback={null} resetKey={pathname}>
          <Outlet />
        </QueryBoundary>
      </main>
      <Footer settings={settings} />
      <WhatsAppFab />
      <AddedToast />
      <CartDrawer settings={settings} />
      {/* Scroll arriba al entrar a una página nueva; al volver atrás recupera donde estabas */}
      <ScrollRestoration />
    </div>
  )
}
