// Une clases CSS ignorando valores vacíos. Alcanza mientras no haya clases en conflicto (si pasa: tailwind-merge).
export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(' ')
}
