import { cn } from '../../lib/cn'
import { MinusIcon, PlusIcon } from './icons'

type QuantityStepperProps = {
  value: number
  onChange: (value: number) => void
  /** Cantidad mínima del producto (minQuantity). */
  min?: number
  max?: number
}

// El ::after amplía cada botón a 44px de alto (el contorno del conjunto le resta 3px).
const stepButton = cn(
  'relative grid h-full w-11 cursor-pointer place-items-center hover:bg-amarillo-suave',
  'after:absolute after:inset-x-0 after:-inset-y-[1.5px] after:content-[""]',
  'disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent',
)

export default function QuantityStepper({
  value,
  onChange,
  min = 1,
  max,
}: QuantityStepperProps) {
  return (
    <div className="inline-flex h-11 items-center rounded-pill border-[1.5px] border-tinta bg-blanco">
      <button
        type="button"
        aria-label="Quitar una unidad"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className={cn(stepButton, 'rounded-l-pill')}
      >
        <MinusIcon className="size-4" />
      </button>
      <output className="w-10 text-center text-body font-extrabold tabular-nums">
        {value}
      </output>
      <button
        type="button"
        aria-label="Agregar una unidad"
        disabled={max !== undefined && value >= max}
        onClick={() =>
          onChange(max === undefined ? value + 1 : Math.min(max, value + 1))
        }
        className={cn(stepButton, 'rounded-r-pill')}
      >
        <PlusIcon className="size-4" />
      </button>
    </div>
  )
}
