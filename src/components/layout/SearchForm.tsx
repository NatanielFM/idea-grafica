import { useId, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { cn } from '../../lib/cn'
import { CloseIcon, SearchIcon } from '../ui/icons'

type SearchFormProps = {
  className?: string
  autoFocus?: boolean
  /** Se llama después de buscar (el buscador móvil se cierra). */
  onSearch?: () => void
}

export default function SearchForm({
  className,
  autoFocus,
  onSearch,
}: SearchFormProps) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const inputRef = useRef<HTMLInputElement>(null)
  const id = useId()

  return (
    <form
      role="search"
      className={cn('relative w-full', className)}
      onSubmit={(event) => {
        event.preventDefault()
        const q = query.trim()
        // shortcut: la home todavía no filtra por ?q=; se conecta cuando exista la grilla del catálogo.
        navigate(q ? `/?q=${encodeURIComponent(q)}` : '/')
        onSearch?.()
      }}
    >
      <label htmlFor={id} className="sr-only">
        Buscar productos
      </label>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2" />
      <input
        ref={inputRef}
        id={id}
        type="search"
        name="q"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        autoFocus={autoFocus}
        autoComplete="off"
        enterKeyHint="search"
        placeholder="Buscá tarjetas, bolsas, agendas…"
        className="h-11 w-full rounded-pill border-[1.5px] border-tinta bg-blanco pr-11 pl-11 text-body text-tinta placeholder:text-lapiz [&::-webkit-search-cancel-button]:appearance-none"
      />
      {query && (
        <button
          type="button"
          aria-label="Limpiar búsqueda"
          onClick={() => {
            setQuery('')
            inputRef.current?.focus()
          }}
          className="absolute top-0 right-0 grid size-11 cursor-pointer place-items-center rounded-pill"
        >
          <CloseIcon className="size-4" />
        </button>
      )}
    </form>
  )
}
