import { cn } from '../../lib/cn'

type ToggleProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Lo que lee el lector de pantalla: "Visible: Tarjetas personales". */
  label: string
  disabled?: boolean
}

// Interruptor de DESIGN.md: 44 × 26, apagado Borde Suave, encendido Tinta con círculo Amarillo.
// El botón mide 44 de alto para el área táctil; el trazo visible es más bajo.
export default function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:opacity-45"
    >
      <span
        className={cn(
          'relative block h-[26px] w-11 rounded-pill border-[1.5px] border-tinta transition-colors duration-150',
          checked ? 'bg-tinta' : 'bg-borde',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 size-5 rounded-pill border-[1.5px] border-tinta transition-transform duration-150',
            checked ? 'translate-x-[18px] bg-amarillo' : 'bg-blanco',
          )}
        />
      </span>
    </button>
  )
}
