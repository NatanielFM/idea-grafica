import Skeleton from '../ui/Skeleton'

// Píldoras de 40px como los chips; como en CategoryChips, en celular la fila se corta en el borde.
const widths = ['w-20', 'w-36', 'w-24', 'w-28', 'w-32', 'w-24']

export default function CategoryChipsSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="-mx-4 flex gap-2 overflow-hidden px-4 md:mx-0 md:flex-wrap md:px-0"
    >
      {widths.map((width, i) => (
        <Skeleton key={i} className={`h-10 shrink-0 rounded-pill ${width}`} />
      ))}
    </div>
  )
}
