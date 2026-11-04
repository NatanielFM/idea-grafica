import { useRef, useState } from 'react'
import { Link } from 'react-router'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import { BagIcon, CloseIcon, SearchIcon } from '../ui/icons'
import Logo from './Logo'
import SearchForm from './SearchForm'

// shortcut: el carrito todavía no existe; cuando esté el store de Zustand, este número sale de ahí.
const cartCount = 0

export default function Header({ businessName }: { businessName: string }) {
  const [searchOpen, setSearchOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)

  const closeSearch = () => {
    setSearchOpen(false)
    toggleRef.current?.focus() // el foco vuelve a la lupa, no se pierde
  }

  return (
    <header className="sticky top-0 z-30 border-b-[1.5px] border-tinta bg-papel">
      <div className="relative mx-auto flex h-16 max-w-page items-center gap-4 px-4 md:px-6 lg:px-8">
        <Link to="/" className="inline-flex min-h-11 shrink-0 items-center">
          <Logo name={businessName} />
        </Link>

        <div className="hidden flex-1 justify-center md:flex">
          <SearchForm className="max-w-md" />
        </div>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Button
            ref={toggleRef}
            variant="contorno"
            size="icon"
            aria-label="Buscar"
            aria-expanded={searchOpen}
            aria-controls="buscador-movil"
            onClick={() => setSearchOpen(true)}
            className="md:hidden"
          >
            <SearchIcon className="size-5" />
          </Button>
          <Button
            variant="contorno"
            size="icon"
            aria-label={`Ver carrito, ${cartCount} productos`}
            className="relative"
          >
            <BagIcon className="size-5" />
            <Badge variant="contador" className="absolute -top-1.5 -right-1.5">
              {cartCount}
            </Badge>
          </Button>
        </div>

        {searchOpen && (
          <div
            id="buscador-movil"
            className="absolute inset-0 flex items-center gap-2 bg-papel px-4 md:hidden"
            onKeyDown={(event) => {
              if (event.key === 'Escape') closeSearch()
            }}
          >
            <SearchForm autoFocus onSearch={() => setSearchOpen(false)} />
            <Button
              variant="contorno"
              size="icon"
              aria-label="Cerrar buscador"
              onClick={closeSearch}
            >
              <CloseIcon className="size-5" />
            </Button>
          </div>
        )}
      </div>
    </header>
  )
}
