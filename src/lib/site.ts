// La URL pública sale de VITE_SITE_URL (.env local y variable de build en Cloudflare); nunca se escribe a mano.
// Sin la barra final: si la variable viene como "https://.../", los links no quedan con "//producto".
export const SITE_URL: string = (import.meta.env.VITE_SITE_URL ?? '').replace(
  /\/+$/,
  '',
)

export const productUrl = (slug: string) => `${SITE_URL}/producto/${slug}`

// Solo para la pantalla de error: si la API está caída no hay settings de donde sacar el número. Mismo valor que settings.whatsappNumber.
export const FALLBACK_WHATSAPP_NUMBER: string | undefined =
  import.meta.env.VITE_WHATSAPP_NUMBER || undefined

export const categoryUrl = (slug: string) => `${SITE_URL}/categoria/${slug}`
