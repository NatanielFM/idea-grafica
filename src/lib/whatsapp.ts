// Link wa.me: el número sale de settings (solo dígitos, con 54 y 9) y el mensaje va codificado.
export function whatsappUrl(number: string, message?: string): string {
  const base = `https://wa.me/${number}`
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}
