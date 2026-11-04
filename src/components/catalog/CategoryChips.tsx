import type { Category } from '../../shared/catalog-schema'
import Chip from '../ui/Chip'

type CategoryChipsProps = {
  categories: Category[]
  /** Slug activo; undefined = "Todos". */
  active: string | undefined
  onSelect: (slug: string | undefined) => void
}

// Siempre generada desde los datos. En celular se desliza (sin barra) y el último chip queda cortado.
export default function CategoryChips({
  categories,
  active,
  onSelect,
}: CategoryChipsProps) {
  return (
    <div
      role="group"
      aria-label="Categorías"
      // py-2/-my-2: aire para que el aro de foco no se corte con el overflow
      className="-mx-4 -my-2 flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden"
      // Chrome no desplaza la fila al llegar con Tab al último chip: lo centramos a mano (solo horizontal, solo con teclado).
      onFocus={(event) => {
        if (!event.target.matches(':focus-visible')) return
        const row = event.currentTarget.getBoundingClientRect()
        const chip = event.target.getBoundingClientRect()
        event.currentTarget.scrollBy({
          left: chip.left - row.left - (row.width - chip.width) / 2,
        })
      }}
    >
      <Chip active={active === undefined} onClick={() => onSelect(undefined)}>
        Todos
      </Chip>
      {categories.map((category) => (
        <Chip
          key={category.id}
          active={active === category.slug}
          onClick={() => onSelect(category.slug)}
        >
          {category.name}
        </Chip>
      ))}
    </div>
  )
}
