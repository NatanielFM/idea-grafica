// Precios en ARS, enteros, sin decimales (regla de negocio de CLAUDE.md).
export function formatPrice(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value)
}
